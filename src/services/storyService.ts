import path from "node:path";

import { StoryConfigService } from "./storyConfigService";
import { AudioService } from "./audioService";
import { SubtitleService } from "./substitleService";

import {
  getTitleCardDurationInFrames,
} from "../utils/titleCardConfig";

import type {
  PreparedStory,
  PreparedScene,
} from "../models/story";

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

      const subtitles =
        await this.subtitleService.getSubtitles(audioPath);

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