import path from "node:path";

import { StoryConfigService } from "./storyConfigService";
import { AudioService } from "./audioService";
import { SubtitleService } from "./subtitleService";

import {
  getTitleCardDurationInFrames,
} from "../utils/titleCardConfig";

import type {
  Scene,
  PreparedStory,
  PreparedScene,
  Subtitle,
} from "../models/story";

import type {
  PreparedDialogue,
} from "../models/dialogue";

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

  private readonly storyConfigService =
    new StoryConfigService();

  private readonly audioService =
    new AudioService();

  private readonly subtitleService =
    new SubtitleService();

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

    const story =
      await this.storyConfigService.loadStory(storyPath);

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
   * narración tradicional.
   *
   * Conserva el comportamiento original del sistema
   * para garantizar la compatibilidad con historias
   * generadas anteriormente.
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

    const audioPath = path.join(
      "public",
      scene.audio
    );

    const durationInSeconds =
      await this.audioService.getDuration(audioPath);

    const durationInFrames = Math.ceil(
      durationInSeconds * fps
    );

    const subtitles =
      await this.subtitleService.getSubtitles(
        audioPath,
        scene.text,
        durationInSeconds
      );

    return {
      ...scene,
      dialogues: undefined,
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
   * intervenciones verbales.
   *
   * Construye una línea temporal relativa al inicio
   * de la escena, incorporando las duraciones reales
   * de los audios y las pausas configuradas.
   *
   * @param scene Escena con diálogos resueltos.
   * @param fps Fotogramas por segundo.
   * @param startFrame Fotograma de inicio de la escena.
   * @returns Escena con intervenciones sincronizadas.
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

    // Posición relativa al inicio de la escena.
    let currentFrame = 0;

    for (const dialogue of scene.dialogues) {

      // ======================================
      // PAUSA ANTERIOR
      // ======================================

      currentFrame += Math.round(
        (dialogue.pauseBefore ?? 0) * fps
      );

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

      // ======================================
      // SUBTÍTULOS DE LA INTERVENCIÓN
      // ======================================

      const dialogueSubtitles =
        await this.subtitleService.getSubtitles(
          audioPath,
          dialogue.text,
          durationInSeconds
        );

      // Convertir la posición temporal del diálogo
      // a milisegundos para sincronizar sus subtítulos
      // respecto al inicio de la escena.
      const offsetMs =
        (currentFrame / fps) * 1000;

            // Asociar la identidad visual del personaje
      // a cada bloque de subtítulos de su intervención.
      const speakerSubtitles: Subtitle[] =
        dialogueSubtitles.map(subtitle => ({
          ...subtitle,
          speaker: dialogue.speaker,
          speakerName: dialogue.speakerName,
          highlightColor: dialogue.highlightColor,
        }));

      // Sincronizar los bloques respecto al inicio
      // de la escena, conservando su identidad visual.
      subtitles.push(
        ...this.offsetSubtitles(
          speakerSubtitles,
          offsetMs
        )
      );

      // ======================================
      // REGISTRAR INTERVENCIÓN
      // ======================================

      dialogues.push({
        ...dialogue,
        startFrame: currentFrame,
        durationInSeconds,
        durationInFrames,
      });

      currentFrame += durationInFrames;

      // ======================================
      // PAUSA POSTERIOR
      // ======================================

      currentFrame += Math.round(
        (dialogue.pauseAfter ?? 0) * fps
      );
    }

    return {
      ...scene,
      dialogues,
      durationInSeconds: currentFrame / fps,
      durationInFrames: currentFrame,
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