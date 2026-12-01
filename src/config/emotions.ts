import type {
    EmotionRegistry,
  } from "../models/emotion";
  
  /**
   * Configuración general de emociones de VideoCreator.
   *
   * Cada emoción modifica la velocidad y el tono
   * de la voz original sin reemplazar su identidad.
   *
   * Los valores pueden ajustarse según los resultados
   * obtenidos mediante las pruebas de audio.
   */
  export const DEFAULT_EMOTIONS: EmotionRegistry = {
  
    neutral: {
      rateOffset: 0,
      pitchOffset: 0,
    },
  
    happy: {
      rateOffset: 10,
      pitchOffset: 10,
    },
  
    sad: {
      rateOffset: -15,
      pitchOffset: -10,
    },
  
    angry: {
      rateOffset: 15,
      pitchOffset: 5,
    },
  
    scared: {
      rateOffset: 12,
      pitchOffset: 15,
    },
  
    surprised: {
      rateOffset: 5,
      pitchOffset: 20,
    },
  
    worried: {
      rateOffset: -5,
      pitchOffset: 5,
    },
  
    confused: {
      rateOffset: -10,
      pitchOffset: 5,
    },
  
    excited: {
      rateOffset: 20,
      pitchOffset: 12,
    },
  
    suspense: {
      rateOffset: -15,
      pitchOffset: -10,
    },
  
    calm: {
      rateOffset: -10,
      pitchOffset: -5,
    },
  
  };