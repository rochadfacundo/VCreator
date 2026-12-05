import type {
  NarratorConfig,
  VideoConfig,
  VisualConfig,
  TitleCardConfig,
  MusicConfig,
  SubtitleConfig,
} from "../models/story";
  // ======================================
  // CONFIGURACIÓN GENERAL DEL NARRADOR
  // ======================================
  
  /**
   * Configuración predeterminada del narrador.
   *
   * Se aplica a todas las historias que no definan
   * una configuración de voz particular.
   */
  export const DEFAULT_NARRATOR: NarratorConfig = {
    voice: "en-US-ChristopherNeural",
    rate: "-10%",
    pitch: "-10Hz",
  };


  
  
  // ======================================
  // FORMATOS DE VIDEO
  // ======================================
  
  /**
   * Formatos de video soportados por VideoCreator.
   */
  export type VideoFormat = "long" | "short";
  
  /**
   * Configuración predeterminada para cada formato.
   */
  export const DEFAULT_VIDEO_FORMATS: Record<
    VideoFormat,
    VideoConfig
  > = {
    long: {
      width: 1920,
      height: 1080,
      fps: 30,
    },
  
    short: {
      width: 1080,
      height: 1920,
      fps: 30,
    },
  };
  
  // ======================================
  // CONFIGURACIÓN VISUAL
  // ======================================
  
  /**
   * Efectos visuales y transiciones predeterminadas
   * para las escenas de una historia.
   */
  export const DEFAULT_VISUAL: VisualConfig = {
    effect: "auto",
    intensity: 0.10,
  
    transition: {
      type: "fade",
      durationInSeconds: 0.5,
    },
  };
  
  // ======================================
  // CONFIGURACIÓN MUSICAL
  // ======================================
  
  /**
   * Configuración musical predeterminada.
   *
   * La selección de la pista musical depende
   * de cada historia.
   */
  export const DEFAULT_MUSIC: Omit<
    MusicConfig,
    "file"
  > = {
    enabled: true,
    volume: 0.20,
    loop: true,
    fadeInSeconds: 2,
    fadeOutSeconds: 3,
  };
  
  // ======================================
  // CONFIGURACIÓN DE INTRODUCCIÓN
  // ======================================
  
  /**
   * Configuración visual predeterminada de la intro.
   *
   * El título y subtítulo se obtienen de los datos
   * particulares de cada historia.
   */
  export const DEFAULT_INTRO: Omit<
    TitleCardConfig,
    "enabled" | "text" | "subtitle"
  > = {
    durationInSeconds: 4,
    fadeInSeconds: 1,
    fadeOutSeconds: 1,
    backgroundColor: "#000000",
    textColor: "#FFFFFF",
    subtitleColor: "#D4AF37",
  };
  
  // ======================================
  // CONFIGURACIÓN DE CIERRE
  // ======================================
  
  /**
   * Configuración visual predeterminada del outro.
   *
   * El contenido del texto depende de cada historia.
   */
  export const DEFAULT_OUTRO: Omit<
    TitleCardConfig,
    "enabled" | "text" | "subtitle"
  > = {
    durationInSeconds: 4,
    fadeInSeconds: 1.5,
    fadeOutSeconds: 1,
    backgroundColor: "#000000",
    textColor: "#FFFFFF",
    subtitleColor: "#CCCCCC",
  };

  // ======================================
  // CONFIGURACIÓN DE SUBTÍTULOS
  // ======================================

  /**
   * Configuración predeterminada de subtítulos.
   *
   * Se aplica a todas las historias que no
   * proporcionen una configuración particular.
   *
   * Por defecto, las palabras se resaltan
   * progresivamente durante la narración,
   * conservando su color hasta finalizar
   * el bloque correspondiente.
   */
  export const DEFAULT_SUBTITLES: SubtitleConfig = {
    enabled: true,
    mode: "progressive",

    textColor: "#FFFFFF",
    highlightColor: "#FACC15",
    backgroundColor: "rgba(0, 0, 0, 0.75)",

    fontSize: 54,
    fontWeight: 600,
    fontFamily: "Nunito, sans-serif",

    paddingBottom: 65,
  };

  /**
 * Margen inferior predeterminado de los subtítulos
 * según el formato del video.
 *
 * En videos verticales se reserva un espacio mayor
 * para evitar superposiciones con la interfaz de
 * YouTube Shorts.
 *
 * Los videos horizontales conservan el margen habitual.
 */
export const DEFAULT_SUBTITLE_PADDING: Record<VideoFormat, number> = {
  long: 65,
  short: 360,
};

  
  // ======================================
  // CONFIGURACIÓN GENERAL DE HISTORIAS
  // ======================================
  
  /**
   * Valores generales utilizados cuando una historia
   * no proporciona una configuración particular.
   */
  export const DEFAULT_LANGUAGE = "en-US";
  
  export const DEFAULT_FORMAT: VideoFormat = "long";
  
  /**
   * Duración del fundido de la última escena
   * hacia la pantalla de cierre.
   */
  export const DEFAULT_OUTRO_TRANSITION_SECONDS = 1.5;