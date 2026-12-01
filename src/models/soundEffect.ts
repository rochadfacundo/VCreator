/**
 * Referencias temporales disponibles para posicionar
 * un efecto sonoro dentro de una escena.
 */
export type SoundEffectReference =
  | "scene-start"
  | "pause-start"
  | "speech-start"
  | "speech-end";

/**
 * Configuración particular de un efecto sonoro.
 *
 * Puede asociarse directamente a una escena
 * o a una intervención verbal.
 */
export interface SoundEffectConfig {

  /** Ruta del recurso relativa al directorio public. */
  file: string;

  /** Volumen de reproducción entre 0 y 1. */
  volume?: number;

  /** Desplazamiento respecto a la referencia, en segundos. */
  startAt?: number;

  /** Duración máxima de reproducción, en segundos. */
  duration?: number;

  /** Referencia temporal utilizada para posicionar el sonido. */
  relativeTo?: SoundEffectReference;
}

/**
 * Efecto sonoro con sus valores predeterminados resueltos.
 */
export interface ResolvedSoundEffect extends SoundEffectConfig {

  volume: number;

  startAt: number;

  relativeTo: SoundEffectReference;
}

/**
 * Efecto sonoro completamente preparado para Remotion.
 *
 * Su posición temporal es relativa al inicio de la escena.
 */
export interface PreparedSoundEffect extends ResolvedSoundEffect {

  /** Fotograma de inicio relativo a la escena. */
  startFrame: number;

  /** Duración efectiva de reproducción en segundos. */
  durationInSeconds: number;

  /** Duración efectiva expresada en fotogramas. */
  durationInFrames: number;
}

/**
 * Posiciones temporales de una intervención verbal.
 *
 * Permiten sincronizar efectos sonoros con las pausas
 * y con el comienzo o final de una intervención.
 */
export interface SoundEffectTimeline {

  pauseStartFrame: number;

  speechStartFrame: number;

  speechEndFrame: number;
}