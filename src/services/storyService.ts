import path from "node:path";

import { StoryConfigService } from "./storyConfigService";
import { AudioService } from "./audioService";

import {
  getTitleCardDurationInFrames,
} from "../utils/titleCardConfig";

import type {
  PreparedStory,
  PreparedScene,
} from "../models/story";
import { SubtitleService } from "./subtitleService";

// ======================================
// SERVICIO DE PROCESAMIENTO DE HISTORIAS
// ======================================

/**
 * Responsable de preparar una historia para su
 * posterior renderizado mediante Remotion.
 *
 * Obtiene la configuración resuelta de la historia
 * y calcula las duraciones, posiciones temporales
 * y subtítulos de cada escena, contemplando
 * las pantallas opcionales de introducción y cierre.
 */
export class StoryService {

  private readonly storyConfigService = new StoryConfigService();
  private readonly audioService = new AudioService();
  private readonly subtitleService = new SubtitleService();

  /**
   * Procesa una historia a partir de su archivo JSON.
   *
   * @param storyPath Ruta del archivo de configuración.
   * @returns Historia preparada para su renderizado.
   */
  public async prepareStory(
    storyPath: string
  ): Promise<PreparedStory> {

    // Obtener la historia con todos sus valores
    // generales y particulares resueltos.
    const story = await this.storyConfigService.loadStory(
      storyPath
    );

    const scenes: PreparedScene[] = [];

    const fps = story.video.fps;

    // ======================================
    // DURACIÓN DE INTRO Y OUTRO
    // ======================================

    const introDurationInFrames =
      getTitleCardDurationInFrames(story.intro, fps);

    const outroDurationInFrames =
      getTitleCardDurationInFrames(story.outro, fps);

    // Las escenas comienzan después de la introducción.
    // Si no existe una intro, comienzan en el frame cero.
    let currentFrame = introDurationInFrames;

    // ======================================
    // PROCESAMIENTO DE ESCENAS
    // ======================================

    for (const scene of story.scenes) {

      const audioPath = path.join("public", scene.audio);

      const durationInSeconds =
        await this.audioService.getDuration(audioPath);

      const durationInFrames = Math.ceil(
        durationInSeconds * fps
      );

      // Generar los bloques de subtítulos utilizando
      // los metadatos temporales, el texto original
      // y la duración real del audio de la escena.
      //
      // Estos recursos permiten sincronizar el resaltado
      // progresivo de las palabras con la narración.
      const subtitles = await this.subtitleService.getSubtitles(audioPath, scene.text, durationInSeconds);

      scenes.push({
        ...scene,
        durationInSeconds,
        durationInFrames,
        startFrame: currentFrame,
        subtitles,
      });

      currentFrame += durationInFrames;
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
}