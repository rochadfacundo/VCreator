import { readFile } from "node:fs/promises";

import type {
  Story,
  StoryConfig,
  MusicConfig,
  StoryMusicConfig,
  TitleCardConfig,
  StoryTitleCardConfig,
} from "../models/story";

import {
  DEFAULT_LANGUAGE,
  DEFAULT_FORMAT,
  DEFAULT_NARRATOR,
  DEFAULT_VIDEO_FORMATS,
  DEFAULT_MUSIC,
  DEFAULT_INTRO,
  DEFAULT_OUTRO,
} from "../config/defaults";

import { resolveVisualConfig } from "../utils/visualConfig";

/**
 * Servicio responsable de cargar y resolver
 * la configuración de una historia.
 *
 * Combina los valores particulares del archivo JSON
 * con la configuración general de VideoCreator.
 *
 * Los valores particulares tienen prioridad sobre
 * los valores predeterminados.
 */
export class StoryConfigService {

  // ======================================
  // CARGAR HISTORIA
  // ======================================

  /**
   * Lee una historia desde un archivo JSON y
   * resuelve su configuración.
   *
   * @param storyPath Ruta del archivo JSON.
   * @returns Historia con su configuración completa.
   */
  public async loadStory(
    storyPath: string
  ): Promise<Story> {

    const content = await readFile(
      storyPath,
      "utf-8"
    );

    const config: StoryConfig = JSON.parse(content);

    return this.resolveStory(config);
  }

  // ======================================
  // RESOLVER HISTORIA
  // ======================================

  /**
   * Combina la configuración particular de una
   * historia con los valores generales del sistema.
   *
   * @param config Configuración original de la historia.
   * @returns Historia con sus valores resueltos.
   */
  public resolveStory(
    config: StoryConfig
  ): Story {

    if (!config.id?.trim()) {
      throw new Error("Story ID is required");
    }

    if (!config.title?.trim()) {
      throw new Error("Story title is required");
    }

    if (
      !Array.isArray(config.scenes) ||
      config.scenes.length === 0
    ) {
      throw new Error("The story has no scenes");
    }

    // Mantiene la compatibilidad con historias
    // anteriores que definen dimensiones directamente.
    const format =
      config.format ??
      (
        config.video?.width !== undefined &&
        config.video?.height !== undefined
          ? config.video.height > config.video.width
            ? "short"
            : "long"
          : DEFAULT_FORMAT
      );

    const defaultVideo =
      DEFAULT_VIDEO_FORMATS[format];

    if (!defaultVideo) {
      throw new Error(
        `Unsupported video format: ${format}`
      );
    }

    return {
      id: config.id,

      title: config.title,

      language:
        config.language ?? DEFAULT_LANGUAGE,

      format,

      video: {
        ...defaultVideo,
        ...config.video,
      },

      narrator: {
        ...DEFAULT_NARRATOR,
        ...config.narrator,
      },

      music: this.resolveMusic(config.music),

      visual: resolveVisualConfig(config.visual),

      intro: this.resolveTitleCard(
        config.intro,
        DEFAULT_INTRO,
        config.title
      ),

      outro: this.resolveTitleCard(
        config.outro,
        DEFAULT_OUTRO
      ),

      scenes: config.scenes,
    };
  }

  // ======================================
  // RESOLVER MÚSICA
  // ======================================

  /**
   * Resuelve la configuración musical.
   *
   * Si no existe configuración musical o está
   * deshabilitada, la historia no tendrá música.
   *
   * @param config Configuración musical particular.
   * @returns Configuración musical resuelta.
   */
  private resolveMusic(
    config?: StoryMusicConfig
  ): MusicConfig | undefined {

    if (!config || config.enabled === false) {
      return undefined;
    }

    const enabled =
      config.enabled ?? DEFAULT_MUSIC.enabled;

    if (!enabled) {
      return undefined;
    }

    if (!config.file?.trim()) {
      throw new Error(
        "Music file is required when music is enabled"
      );
    }

    return {
      ...DEFAULT_MUSIC,
      ...config,
      enabled,
      file: config.file,
    };
  }

  // ======================================
  // RESOLVER INTRO Y OUTRO
  // ======================================

  /**
   * Resuelve una pantalla de introducción o cierre.
   *
   * Las pantallas son opcionales y solamente
   * se incorporan cuando están habilitadas.
   *
   * @param config Configuración particular.
   * @param defaults Configuración general de la pantalla.
   * @param defaultText Texto principal predeterminado.
   * @returns Configuración completa de la pantalla.
   */
  private resolveTitleCard(
    config: StoryTitleCardConfig | undefined,

    defaults: Omit<
      TitleCardConfig,
      "enabled" | "text" | "subtitle"
    >,

    defaultText?: string

  ): TitleCardConfig | undefined {

    if (!config || config.enabled !== true) {
      return undefined;
    }

    const text =
      config.text ?? defaultText;

    if (!text?.trim()) {
      throw new Error(
        "Title card text is required"
      );
    }

    const resolved: TitleCardConfig = {
      ...defaults,
      ...config,
      enabled: true,
      text,
    };

    if (
      !Number.isFinite(resolved.durationInSeconds) ||
      resolved.durationInSeconds <= 0
    ) {
      throw new Error(
        "Title card duration must be greater than zero"
      );
    }

    return resolved;
  }
}