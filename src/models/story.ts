// ======================================
// CONFIGURACIÓN DEL NARRADOR Y VIDEO
// ======================================

export interface NarratorConfig {
  voice: string;
  rate: string;
  pitch: string;
}

/**
 * Formatos de video soportados por VideoCreator.
 */
export type VideoFormat = "long" | "short";

export interface VideoConfig {
  width: number;
  height: number;
  fps: number;
}

// ======================================
// CONFIGURACIÓN VISUAL
// ======================================

export type VisualEffect =
  | "auto"
  | "none"
  | "zoom-in"
  | "zoom-out"
  | "pan-left"
  | "pan-right"
  | "pan-up"
  | "pan-down";

export type TransitionType =
  | "none"
  | "fade";

export interface TransitionConfig {
  type?: TransitionType;
  durationInSeconds?: number;
}

export interface VisualConfig {
  effect?: VisualEffect;
  intensity?: number;
  transition?: TransitionConfig;
}

/**
 * Configuración visual con todos sus valores resueltos.
 */
export interface ResolvedVisualConfig {
  effect: VisualEffect;
  intensity: number;

  transition: {
    type: TransitionType;
    durationInSeconds: number;
  };
}

// ======================================
// CONFIGURACIÓN MUSICAL
// ======================================

export interface MusicConfig {
  enabled: boolean;
  file: string;
  volume: number;
  loop: boolean;
  fadeInSeconds: number;
  fadeOutSeconds: number;
}

/**
 * Configuración musical particular de una historia.
 *
 * Permite omitir los valores que serán obtenidos
 * de la configuración general.
 *
 * El archivo musical será obligatorio cuando
 * la música esté habilitada.
 */
export type StoryMusicConfig = Partial<MusicConfig>;

// ======================================
// CONFIGURACIÓN DE INTRO Y OUTRO
// ======================================

/**
 * Configuración completa de una pantalla
 * de presentación o cierre.
 */
export interface TitleCardConfig {
  /** Indica si la pantalla está habilitada. */
  enabled: boolean;

  /** Texto principal de la pantalla. */
  text: string;

  /** Texto secundario opcional. */
  subtitle?: string;

  /** Duración total de la pantalla en segundos. */
  durationInSeconds: number;

  /** Duración del efecto de aparición gradual. */
  fadeInSeconds?: number;

  /** Duración del efecto de desaparición gradual. */
  fadeOutSeconds?: number;

  /** Color de fondo de la pantalla. */
  backgroundColor?: string;

  /** Color del texto principal. */
  textColor?: string;

  /** Color del texto secundario. */
  subtitleColor?: string;
}

/**
 * Configuración particular de una pantalla.
 *
 * Los valores omitidos serán obtenidos de
 * la configuración general de VideoCreator.
 */
export type StoryTitleCardConfig = Partial<TitleCardConfig>;

// ======================================
// ESCENAS
// ======================================

export interface Scene {
  id: number;
  image: string;
  audio: string;
  text: string;
  visual?: VisualConfig;
}

// ======================================
// CONFIGURACIÓN PARTICULAR DE HISTORIA
// ======================================

/**
 * Representa la configuración original de una historia,
 * almacenada en su correspondiente archivo JSON.
 *
 * Permite omitir configuraciones generales y definir
 * únicamente los valores particulares del video.
 */
export interface StoryConfig {
  id: string;
  title: string;

  language?: string;

  format?: VideoFormat;

  video?: Partial<VideoConfig>;

  narrator?: Partial<NarratorConfig>;

  music?: StoryMusicConfig;

  visual?: VisualConfig;

  intro?: StoryTitleCardConfig;

  outro?: StoryTitleCardConfig;

  scenes: Scene[];
}

// ======================================
// HISTORIA CON CONFIGURACIÓN RESUELTA
// ======================================

/**
 * Representa una historia con las configuraciones
 * necesarias para generar sus recursos audiovisuales.
 *
 * Es el resultado de combinar la configuración
 * particular con los valores generales del sistema.
 */
export interface Story {
  id: string;
  title: string;
  language: string;

  format?: VideoFormat;

  video: VideoConfig;
  narrator: NarratorConfig;

  music?: MusicConfig;
  visual?: VisualConfig;

  intro?: TitleCardConfig;
  outro?: TitleCardConfig;

  scenes: Scene[];
}

// ======================================
// SUBTÍTULOS
// ======================================

export interface Subtitle {
  startMs: number;
  endMs: number;
  text: string;
}

// ======================================
// HISTORIA PROCESADA
// ======================================

/**
 * Escena con su información temporal y subtítulos
 * calculados a partir del audio generado.
 */
export interface PreparedScene extends Scene {
  durationInSeconds: number;
  durationInFrames: number;
  startFrame: number;
  subtitles: Subtitle[];
}

/**
 * Historia completamente procesada y lista
 * para ser renderizada mediante Remotion.
 */
export interface PreparedStory extends Story {
  scenes: PreparedScene[];
  totalDurationInFrames: number;
}