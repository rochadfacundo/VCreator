/**
 * Emociones disponibles para las intervenciones
 * verbales de los personajes y del narrador.
 */
export type Emotion =
  | "neutral"
  | "happy"
  | "sad"
  | "angry"
  | "scared"
  | "surprised"
  | "worried"
  | "confused"
  | "excited"
  | "suspense"
  | "calm";

/**
 * Ajustes de voz asociados a una emoción.
 *
 * Los valores representan variaciones respecto
 * a la configuración original del personaje.
 */
export interface EmotionConfig {

  /** Variación de velocidad en puntos porcentuales. */
  rateOffset: number;

  /** Variación del tono expresada en hercios. */
  pitchOffset: number;
}

/**
 * Catálogo de configuraciones emocionales.
 */
export type EmotionRegistry = Record<
  Emotion,
  EmotionConfig
>;