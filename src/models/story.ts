import type {
  Dialogue,
  ResolvedDialogue,
  PreparedDialogue,
} from "./dialogue";

import type {
  SoundEffectConfig,
  ResolvedSoundEffect,
  PreparedSoundEffect,
} from "./soundEffect";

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
// CONFIGURACIÓN DE SUBTÍTULOS
// ======================================

/**
 * Modos de visualización de subtítulos
 * soportados por VideoCreator.
 *
 * classic: muestra todas las palabras con
 * el color principal del texto.
 *
 * highlight: resalta únicamente la palabra
 * que se está pronunciando.
 *
 * progressive: mantiene resaltadas las palabras
 * pronunciadas hasta finalizar el bloque.
 */
export type SubtitleMode =
  | "classic"
  | "highlight"
  | "progressive";

/**
 * Configuración completa de visualización
 * de los subtítulos de una historia.
 *
 * Define tanto su comportamiento durante
 * la narración como su apariencia visual.
 */
export interface SubtitleConfig {

  /** Indica si los subtítulos están habilitados. */
  enabled: boolean;

  /** Modo de resaltado de las palabras. */
  mode: SubtitleMode;

  /** Color de las palabras sin resaltar. */
  textColor: string;

  /** Color de las palabras resaltadas. */
  highlightColor: string;

  /** Color de fondo del bloque de subtítulos. */
  backgroundColor: string;

  /** Tamaño de fuente expresado en píxeles. */
  fontSize: number;

  /** Grosor de la fuente tipográfica. */
  fontWeight: number;

  /** Familia tipográfica utilizada. */
  fontFamily: string;

  /** Distancia inferior respecto al video, en píxeles. */
  paddingBottom: number;

  /**
   * Indica si debe mostrarse el nombre del personaje
   * encima del bloque de subtítulos.
   *
   * Habilitado por defecto.
   */
  showSpeakerName?: boolean;
}

/**
 * Configuración particular de subtítulos
 * definida en el archivo JSON de una historia.
 *
 * Permite sobrescribir únicamente los valores
 * necesarios y conservar los valores generales
 * para las propiedades restantes.
 */
export type StorySubtitleConfig = Partial<SubtitleConfig>;

// ======================================
// ESCENAS
// ======================================

// ======================================
// ESCENAS
// ======================================

/**
 * Configuración original de una escena.
 *
 * Admite una narración tradicional mediante text
 * o múltiples intervenciones mediante dialogues.
 *
 * Ambos formatos son mutuamente excluyentes.
 */
export interface SceneConfig {

  /** Identificador de la escena. */
  id: number;

  /** Ruta relativa de la imagen. */
  image: string;

  /** Ruta base de los recursos de audio. */
  audio: string;

  /** Texto de una narración tradicional. */
  text?: string;

  /** Intervenciones verbales de los personajes. */
  dialogues?: Dialogue[];

  /** Configuración visual particular. */
  visual?: VisualConfig;

  /** Efectos sonoros asociados directamente a la escena. */
  soundEffects?: SoundEffectConfig[];
}

/**
 * Escena con su configuración verbal resuelta.
 *
 * Conserva el formato tradicional de narración
 * e incorpora las intervenciones con sus voces
 * y rutas de audio correspondientes.
 */
export interface Scene extends SceneConfig {

  /** Texto de la narración tradicional. */
  text: string;

  /** Intervenciones con sus configuraciones resueltas. */
  dialogues?: ResolvedDialogue[];

  /** Efectos sonoros con sus configuraciones resueltas. */
  soundEffects?: ResolvedSoundEffect[];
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

  /** Configuración particular de los subtítulos. */
  subtitles?: StorySubtitleConfig;

  intro?: StoryTitleCardConfig;

  outro?: StoryTitleCardConfig;

  scenes: SceneConfig[];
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
  
  /** Configuración resuelta de los subtítulos. */
  subtitles: SubtitleConfig;

  intro?: TitleCardConfig;
  outro?: TitleCardConfig;

  scenes: Scene[];
}

// ======================================
// SUBTÍTULOS
// ======================================

// ======================================
// SINCRONIZACIÓN TEMPORAL DE PALABRAS
// ======================================

/**
 * Representa una palabra pronunciada durante
 * la narración de una escena.
 *
 * Sus intervalos temporales se obtienen directamente
 * de los eventos WordBoundary proporcionados por
 * el servicio de síntesis de voz Edge TTS.
 *
 * Todos los tiempos son relativos al inicio
 * del audio de la escena.
 */
export interface WordTiming {

  /** Texto correspondiente a la palabra. */
  text: string;

  /** Instante de inicio de pronunciación en milisegundos. */
  startMs: number;

  /** Instante de finalización de pronunciación en milisegundos. */
  endMs: number;
}

// ======================================
// SUBTÍTULOS
// ======================================

/**
 * Representa un bloque de subtítulos que será
 * mostrado durante la reproducción de una escena.
 *
 * Puede contener información temporal individual
 * de sus palabras para permitir distintos modos
 * de resaltado durante la narración.
 */
export interface Subtitle {

  /** Instante de aparición del bloque en milisegundos. */
  startMs: number;

  /** Instante de desaparición del bloque en milisegundos. */
  endMs: number;

  /**
   * Texto completo del bloque, incluyendo los signos
   * de puntuación correspondientes a la narración.
   */
  text: string;

  /**
   * Palabras que componen el bloque y sus respectivos
   * intervalos temporales.
   *
   * Permite sincronizar el resaltado individual
   * y progresivo de las palabras con la narración.
   *
   * Se mantiene como propiedad opcional para garantizar
   * la compatibilidad con los subtítulos anteriores.
   */
  words?: WordTiming[];

    /** Identificador del personaje que está hablando. */
    speaker?: string;

    /** Nombre visible del personaje. */
    speakerName?: string;
  
    /** Color particular de resaltado del bloque. */
    highlightColor?: string;
}

// ======================================
// HISTORIA PROCESADA
// ======================================

/**
 * Escena completamente procesada para su
 * reproducción mediante Remotion.
 *
 * Contiene las duraciones, posiciones temporales,
 * intervenciones verbales y subtítulos sincronizados.
 */
export interface PreparedScene extends Scene {

  /** Duración total de la escena en segundos. */
  durationInSeconds: number;

  /** Duración total expresada en fotogramas. */
  durationInFrames: number;

  /** Fotograma de inicio dentro de la historia. */
  startFrame: number;

  /** Subtítulos sincronizados con la escena. */
  subtitles: Subtitle[];

  /** Intervenciones con sus posiciones temporales. */
  dialogues?: PreparedDialogue[];

  /**
   * Efectos sonoros preparados para su reproducción.
   *
   * Incluye tanto los efectos propios de la escena
   * como los asociados a sus intervenciones verbales.
   */
  soundEffects?: PreparedSoundEffect[];
}

/**
 * Historia completamente procesada y lista
 * para ser renderizada mediante Remotion.
 */
export interface PreparedStory extends Story {
  scenes: PreparedScene[];
  totalDurationInFrames: number;
}