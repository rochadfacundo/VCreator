import path from "node:path";

import { StoryConfigService } from "./storyConfigService";
import { AudioService } from "./audioService";
import { SubtitleService } from "./subtitleService";

import {
  getTitleCardDurationInFrames,
} from "../utils/titleCardConfig";

import type {
  PreparedSoundEffect,
} from "../models/soundEffect";
import type {
  Scene,
  PreparedStory,
  PreparedScene,
  Subtitle,
} from "../models/story";

import type {
  PreparedDialogue,
} from "../models/dialogue";
import { SoundEffectService } from "./soundEffectService";

// ======================================
// SERVICIO DE PROCESAMIENTO DE HISTORIAS
// ======================================

/**
 * Responsable de preparar una historia para su
 * posterior renderizado mediante Remotion.
 *
 * Calcula las duraciones, posiciones temporales
 * y subtítulos de cada escena.
 *
 * Admite narraciones tradicionales y conversaciones
 * entre múltiples personajes, contemplando las pausas
 * anteriores y posteriores a cada intervención.
 */
export class StoryService {

  private readonly storyConfigService = new StoryConfigService();

  private readonly audioService = new AudioService();

  private readonly subtitleService = new SubtitleService();

  private readonly soundEffectService = new SoundEffectService();

  // ======================================
  // PROCESAMIENTO DE HISTORIAS
  // ======================================

  /**
   * Procesa una historia a partir de su archivo JSON.
   *
   * @param storyPath Ruta del archivo de configuración.
   * @returns Historia preparada para su renderizado.
   */
  public async prepareStory(
    storyPath: string
  ): Promise<PreparedStory> {

    const story =  await this.storyConfigService.loadStory(storyPath);

    const scenes: PreparedScene[] = [];

    const fps = story.video.fps;

    // ======================================
    // DURACIÓN DE INTRO Y OUTRO
    // ======================================

    const introDurationInFrames =
      getTitleCardDurationInFrames(story.intro, fps);

    const outroDurationInFrames =
      getTitleCardDurationInFrames(story.outro, fps);

    let currentFrame = introDurationInFrames;

    // ======================================
    // PROCESAMIENTO DE ESCENAS
    // ======================================

    for (const scene of story.scenes) {

      const preparedScene =
        scene.dialogues !== undefined
          ? await this.prepareDialogueScene(
              scene,
              fps,
              currentFrame
            )
          : await this.prepareNarrationScene(
              scene,
              fps,
              currentFrame
            );

      scenes.push(preparedScene);

      currentFrame += preparedScene.durationInFrames;
    }

    // ======================================
    // DURACIÓN TOTAL DEL VIDEO
    // ======================================

    const totalDurationInFrames =
      currentFrame + outroDurationInFrames;

    return {
      ...story,
      scenes,
      totalDurationInFrames,
    };
  }

  // ======================================
  // ESCENAS CON NARRACIÓN TRADICIONAL
  // ======================================

  /**
   * Procesa una escena que contiene una única
   * narración tradicional y efectos sonoros opcionales.
   *
   * Conserva la compatibilidad con historias anteriores
   * y extiende la duración de la escena cuando algún
   * efecto sonoro finaliza después de la narración.
   *
   * @param scene Escena con su configuración resuelta.
   * @param fps Fotogramas por segundo.
   * @param startFrame Fotograma de inicio de la escena.
   * @returns Escena preparada para Remotion.
   */
  private async prepareNarrationScene(
    scene: Scene,
    fps: number,
    startFrame: number
  ): Promise<PreparedScene> {

    // ======================================
    // 1. PROCESAR NARRACIÓN
    // ======================================

    const audioPath = path.join(
      "public",
      scene.audio
    );

    const narrationDuration =
      await this.audioService.getDuration(audioPath);

    const narrationFrames = Math.ceil(
      narrationDuration * fps
    );

    // ======================================
    // 2. GENERAR SUBTÍTULOS
    // ======================================

    const subtitles =
      await this.subtitleService.getSubtitles(
        audioPath,
        scene.text,
        narrationDuration
      );

    // ======================================
    // 3. PROCESAR EFECTOS SONOROS
    // ======================================

    const soundEffects =
      await this.soundEffectService.prepareEffects(
        scene.soundEffects,
        fps
      );

    const soundEffectsEndFrame =
      this.soundEffectService.getEndFrame(
        soundEffects
      );

    // ======================================
    // 4. CALCULAR DURACIÓN FINAL
    // ======================================

    const durationInFrames = Math.max(
      narrationFrames,
      soundEffectsEndFrame
    );

    // Conservar la duración original de las escenas
    // cuando ningún efecto extiende su reproducción.
    const durationInSeconds =
      durationInFrames === narrationFrames
        ? narrationDuration
        : durationInFrames / fps;

    return {
      ...scene,

      dialogues: undefined,

      soundEffects,

      durationInSeconds,

      durationInFrames,

      startFrame,

      subtitles,
    };
  }

  // ======================================
  // ESCENAS CON DIÁLOGOS
  // ======================================

  /**
   * Procesa una escena compuesta por múltiples
   * intervenciones verbales y efectos sonoros.
   *
   * Construye una línea temporal relativa al inicio
   * de la escena, contemplando las duraciones reales
   * de los audios, pausas y efectos asociados.
   *
   * @param scene Escena con diálogos resueltos.
   * @param fps Fotogramas por segundo.
   * @param startFrame Fotograma de inicio de la escena.
   * @returns Escena preparada para Remotion.
   */
  private async prepareDialogueScene(
    scene: Scene,
    fps: number,
    startFrame: number
  ): Promise<PreparedScene> {

    if (!scene.dialogues?.length) {
      throw new Error(
        `Scene ${scene.id}: dialogues are required`
      );
    }

    const dialogues: PreparedDialogue[] = [];

    const subtitles: Subtitle[] = [];

    // ======================================
    // 1. EFECTOS GENERALES DE LA ESCENA
    // ======================================

    const soundEffects: PreparedSoundEffect[] =
      await this.soundEffectService.prepareEffects(
        scene.soundEffects,
        fps
      );

    // Posición relativa al inicio de la escena.
    let currentFrame = 0;

    // ======================================
    // 2. PROCESAR INTERVENCIONES
    // ======================================

    for (const dialogue of scene.dialogues) {

      // ======================================
      // PAUSA ANTERIOR
      // ======================================

      const pauseStartFrame = currentFrame;

      currentFrame += Math.round(
        (dialogue.pauseBefore ?? 0) * fps
      );

      const speechStartFrame = currentFrame;

      // ======================================
      // DURACIÓN DEL AUDIO
      // ======================================

      const audioPath = path.join(
        "public",
        dialogue.audio
      );

      const durationInSeconds =
        await this.audioService.getDuration(audioPath);

      const durationInFrames = Math.ceil(
        durationInSeconds * fps
      );

      const speechEndFrame =
        speechStartFrame + durationInFrames;

      // ======================================
      // SUBTÍTULOS DE LA INTERVENCIÓN
      // ======================================

      const dialogueSubtitles =
        await this.subtitleService.getSubtitles(
          audioPath,
          dialogue.text,
          durationInSeconds
        );

      const offsetMs =
        (speechStartFrame / fps) * 1000;

      // Asociar la identidad visual del personaje
      // a cada bloque de subtítulos.
      const speakerSubtitles: Subtitle[] =
        dialogueSubtitles.map(subtitle => ({
          ...subtitle,

          speaker: dialogue.speaker,

          speakerName: dialogue.speakerName,

          highlightColor: dialogue.highlightColor,
        }));

      subtitles.push(
        ...this.offsetSubtitles(
          speakerSubtitles,
          offsetMs
        )
      );

      // ======================================
      // EFECTOS SONOROS DE LA INTERVENCIÓN
      // ======================================

      const dialogueSoundEffects =
        await this.soundEffectService.prepareEffects(
          dialogue.soundEffects,
          fps,
          {
            pauseStartFrame,
            speechStartFrame,
            speechEndFrame,
          }
        );

      // Centralizar todos los efectos preparados
      // dentro de la escena.
      soundEffects.push(
        ...dialogueSoundEffects
      );

      // ======================================
      // REGISTRAR INTERVENCIÓN
      // ======================================

      dialogues.push({
        ...dialogue,

        startFrame: speechStartFrame,

        durationInSeconds,

        durationInFrames,
      });

      currentFrame = speechEndFrame;

      // ======================================
      // PAUSA POSTERIOR
      // ======================================

      currentFrame += Math.round(
        (dialogue.pauseAfter ?? 0) * fps
      );
    }

    // ======================================
    // 3. CALCULAR DURACIÓN FINAL DE LA ESCENA
    // ======================================

    const soundEffectsEndFrame =
      this.soundEffectService.getEndFrame(
        soundEffects
      );

    // Evitar que un efecto sonoro sea interrumpido
    // cuando finalizan las intervenciones verbales.
    const durationInFrames = Math.max(
      currentFrame,
      soundEffectsEndFrame
    );

    return {
      ...scene,

      dialogues,

      soundEffects,

      durationInSeconds: durationInFrames / fps,

      durationInFrames,

      startFrame,

      subtitles,
    };
  }

  // ======================================
  // SINCRONIZACIÓN DE SUBTÍTULOS
  // ======================================

  /**
   * Desplaza los intervalos temporales de los
   * subtítulos y sus palabras individuales.
   *
   * Permite convertir tiempos relativos al audio
   * de una intervención en tiempos relativos
   * al inicio de la escena.
   *
   * No modifica los subtítulos originales.
   *
   * @param subtitles Subtítulos de una intervención.
   * @param offsetMs Desplazamiento en milisegundos.
   * @returns Subtítulos sincronizados con la escena.
   */
  private offsetSubtitles(
    subtitles: Subtitle[],
    offsetMs: number
  ): Subtitle[] {

    return subtitles.map(subtitle => ({
      ...subtitle,

      startMs: subtitle.startMs + offsetMs,

      endMs: subtitle.endMs + offsetMs,

      words: subtitle.words?.map(word => ({
        ...word,
        startMs: word.startMs + offsetMs,
        endMs: word.endMs + offsetMs,
      })),
    }));
  }

}