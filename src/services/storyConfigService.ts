import { readFile } from "node:fs/promises";

import type {
  Story,
  StoryConfig,
  MusicConfig,
  StoryMusicConfig,
  TitleCardConfig,
  StoryTitleCardConfig,
  SubtitleConfig,
  StorySubtitleConfig,
} from "../models/story";

import type {
  Scene,
  SceneConfig,
  NarratorConfig,
} from "../models/story";

import { DialogueService } from "./dialogueService";

import {
  DEFAULT_LANGUAGE,
  DEFAULT_FORMAT,
  DEFAULT_NARRATOR,
  DEFAULT_VIDEO_FORMATS,
  DEFAULT_MUSIC,
  DEFAULT_INTRO,
  DEFAULT_OUTRO,
  DEFAULT_SUBTITLES,
  DEFAULT_SUBTITLE_PADDING,
  type VideoFormat,
} from "../config/defaults";

import { resolveVisualConfig } from "../utils/visualConfig";
import { SoundEffectService } from "./soundEffectService";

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


  /** Servicio responsable de resolver las intervenciones verbales. */
  private readonly dialogueService = new DialogueService();

  /** Servicio responsable de resolver los efectos sonoros. */
  private readonly soundEffectService = new SoundEffectService();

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

    // Resolver la configuración del narrador antes
    // de procesar las intervenciones de las escenas.
    const narrator: NarratorConfig = {
      ...DEFAULT_NARRATOR,
      ...config.narrator,
    };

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

      narrator,

      music: this.resolveMusic(config.music),

      visual: resolveVisualConfig(config.visual),

      subtitles: this.resolveSubtitles(format, config.subtitles),

      intro: this.resolveTitleCard(
        config.intro,
        DEFAULT_INTRO,
        config.title
      ),

      outro: this.resolveTitleCard(
        config.outro,
        DEFAULT_OUTRO
      ),

      scenes: config.scenes.map(scene => this.resolveScene(scene, narrator)),
    };
  }

  // ======================================
  // RESOLVER ESCENAS
  // ======================================

  /**
   * Resuelve la configuración verbal y sonora de una escena.
   *
   * Admite narraciones tradicionales y conversaciones
   * entre múltiples personajes, incorporando efectos
   * sonoros independientes de las voces.
   *
   * @param scene Configuración original de la escena.
   * @param narrator Configuración resuelta del narrador.
   * @returns Escena con sus configuraciones resueltas.
   */
  private resolveScene(
    scene: SceneConfig,
    narrator: NarratorConfig
  ): Scene {

    // ======================================
    // VALIDAR RECURSOS
    // ======================================

    if (
      typeof scene.image !== "string" ||
      !scene.image.trim()
    ) {
      throw new Error(
        `Scene ${scene.id}: image is required`
      );
    }

    if (
      typeof scene.audio !== "string" ||
      !scene.audio.trim() ||
      !/\.mp3$/i.test(scene.audio)
    ) {
      throw new Error(
        `Scene ${scene.id}: valid MP3 audio path is required`
      );
    }

    // ======================================
    // IDENTIFICAR FORMATO VERBAL
    // ======================================

    const hasText =
      typeof scene.text === "string" &&
      scene.text.trim().length > 0;

    const hasDialogues =
      scene.dialogues !== undefined;

    if (hasText && hasDialogues) {
      throw new Error(
        `Scene ${scene.id}: text and dialogues cannot coexist`
      );
    }

    if (!hasText && !hasDialogues) {
      throw new Error(
        `Scene ${scene.id}: text or dialogues are required`
      );
    }

    // ======================================
    // RESOLVER EFECTOS SONOROS
    // ======================================

    const soundEffects =
      this.soundEffectService.resolveEffects(
        scene.soundEffects,
        "scene"
      );

    // ======================================
    // ESCENA CON DIÁLOGOS
    // ======================================

    if (scene.dialogues !== undefined) {

      const dialogues =
        this.dialogueService.resolveDialogues(
          scene.dialogues,
          narrator,
          scene.audio
        );

      return {
        ...scene,

        text: dialogues
          .map(dialogue => dialogue.text)
          .join(" "),

        dialogues,

        soundEffects,
      };
    }

    // ======================================
    // NARRACIÓN TRADICIONAL
    // ======================================

    return {
      ...scene,

      text: scene.text!,

      dialogues: undefined,

      soundEffects,
    };
  }



  // ======================================
  // RESOLVER SUBTÍTULOS
  // ======================================

  /**
   * Resuelve la configuración de subtítulos de una historia
   * considerando el formato del video.
   *
   * Combina los valores generales del sistema, los valores
   * específicos del formato y las preferencias particulares
   * definidas en el archivo JSON.
   *
   * Valida las propiedades visuales antes de iniciar
   * el procesamiento audiovisual.
   *
   * @param format Formato del video.
   * @param config Configuración particular de subtítulos.
   * @returns Configuración completa y validada.
   * @throws Error Si alguna propiedad resulta inválida.
   */
  private resolveSubtitles(format: VideoFormat, config?: StorySubtitleConfig): SubtitleConfig {

  const resolved: SubtitleConfig = {
    ...DEFAULT_SUBTITLES,

    // Aplicar el margen correspondiente al formato.
    paddingBottom: DEFAULT_SUBTITLE_PADDING[format],

    // Las preferencias particulares tienen prioridad.
    ...config,
  };

    // ======================================
    // VALIDAR ESTADO
    // ======================================

    if (typeof resolved.enabled !== "boolean") {
      throw new Error(
        "Subtitle enabled must be a boolean"
      );
    }

    // ======================================
    // VALIDAR MODO DE VISUALIZACIÓN
    // ======================================

    const supportedModes = [
      "classic",
      "highlight",
      "progressive",
    ];

    if (!supportedModes.includes(resolved.mode)) {
      throw new Error(
        `Unsupported subtitle mode: ${resolved.mode}`
      );
    }

    // ======================================
    // VALIDAR TAMAÑO DE FUENTE
    // ======================================

    if (
      !Number.isFinite(resolved.fontSize) ||
      resolved.fontSize <= 0
    ) {
      throw new Error(
        "Subtitle font size must be greater than zero"
      );
    }

    // ======================================
    // VALIDAR GROSOR DE FUENTE
    // ======================================

    if (
      !Number.isFinite(resolved.fontWeight) ||
      resolved.fontWeight < 100 ||
      resolved.fontWeight > 900
    ) {
      throw new Error(
        "Subtitle font weight must be between 100 and 900"
      );
    }

    // ======================================
    // VALIDAR POSICIÓN VERTICAL
    // ======================================

    if (
      !Number.isFinite(resolved.paddingBottom) ||
      resolved.paddingBottom < 0
    ) {
      throw new Error(
        "Subtitle bottom padding cannot be negative"
      );
    }

    // ======================================
    // VALIDAR PROPIEDADES VISUALES
    // ======================================

    const visualProperties = [
      resolved.textColor,
      resolved.highlightColor,
      resolved.backgroundColor,
      resolved.fontFamily,
    ];

    for (const property of visualProperties) {

      if (
        typeof property !== "string" ||
        !property.trim()
      ) {
        throw new Error(
          "Subtitle visual properties cannot be empty"
        );
      }
    }

    return resolved;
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