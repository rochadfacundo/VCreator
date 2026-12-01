import type { NarratorConfig } from "./story";
import type { Emotion } from "./emotion";

import type {
  SoundEffectConfig,
  ResolvedSoundEffect,
} from "./soundEffect";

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

  /**
   * Efectos sonoros asociados a la intervención verbal.
   *
   * Permite sincronizar sonidos con las pausas,
   * el comienzo o el final de la intervención.
   */
  soundEffects?: SoundEffectConfig[];
}

/**
 * Intervención con su configuración de voz resuelta,
 * efectos sonoros y ruta de audio correspondiente.
 */
export interface ResolvedDialogue extends Dialogue {

  /** Configuración utilizada para sintetizar la voz. */
  voice: NarratorConfig;

  /** Ruta relativa al directorio public. */
  audio: string;

  /** Nombre visible del personaje en los subtítulos. */
  speakerName?: string;

  /**
   * Efectos sonoros con sus configuraciones resueltas
   * y valores predeterminados aplicados.
   */
  soundEffects?: ResolvedSoundEffect[];
}

/**
 * Intervención completamente procesada y preparada
 * para su reproducción mediante Remotion.
 *
 * Su posición temporal es relativa al inicio
 * de la escena a la que pertenece.
 *
 * Los efectos sonoros preparados se centralizan
 * dentro de PreparedScene.
 */
export interface PreparedDialogue extends ResolvedDialogue {

  /** Fotograma de inicio relativo a la escena. */
  startFrame: number;

  /** Duración real del audio en segundos. */
  durationInSeconds: number;

  /** Duración del audio expresada en fotogramas. */
  durationInFrames: number;
}