import type { NarratorConfig } from "./story";
import type { Emotion } from "./emotion";
/**
 * Representa una intervención verbal dentro
 * de una escena de VideoCreator.
 *
 * Puede corresponder al narrador o a cualquiera
 * de los personajes registrados en el sistema.
 */
export interface Dialogue {

  /** Identificador del personaje que interviene. */
  speaker: string;

  /** Texto que será sintetizado. */
  text: string;

  /** Pausa anterior a la intervención, en segundos. */
  pauseBefore?: number;

  /** Pausa posterior a la intervención, en segundos. */
  pauseAfter?: number;

  /**
   * Color particular de resaltado de la intervención.
   *
   * Permite sobrescribir el color general del personaje
   * cuando su vestimenta cambia dentro de una historia.
   */
   highlightColor?: string;

/**
   * Emoción utilizada durante la intervención.
   *
   * Cuando no se especifica, se conserva la
   * configuración habitual de la voz del personaje.
   */
  emotion?: Emotion;
}

/**
 * Intervención con su configuración de voz resuelta
 * y la ruta del recurso de audio correspondiente.
 */
export interface ResolvedDialogue extends Dialogue {

  /** Configuración utilizada para sintetizar la voz. */
  voice: NarratorConfig;

  /** Ruta relativa al directorio public. */
  audio: string;

  /** Nombre visible del personaje en los subtítulos. */
  speakerName?: string;
}

/**
 * Intervención completamente procesada y preparada
 * para su reproducción mediante Remotion.
 *
 * Su posición temporal es relativa al inicio
 * de la escena a la que pertenece.
 */
export interface PreparedDialogue extends ResolvedDialogue {

  /** Fotograma de inicio relativo a la escena. */
  startFrame: number;

  /** Duración real del audio en segundos. */
  durationInSeconds: number;

  /** Duración del audio expresada en fotogramas. */
  durationInFrames: number;
}