import type {
    Emotion,
    EmotionRegistry,
  } from "../models/emotion";
  
  import type {
    NarratorConfig,
  } from "../models/story";
  
  import {
    DEFAULT_EMOTIONS,
  } from "../config/emotions";
  
  /**
   * Responsable de aplicar configuraciones emocionales
   * sobre las voces originales de los personajes.
   *
   * Conserva la identidad del personaje y modifica
   * únicamente los parámetros de velocidad y tono.
   */
  export class EmotionService {
  
    constructor(
      private readonly emotions: EmotionRegistry =
        DEFAULT_EMOTIONS
    ) {}
  
    /**
     * Comprueba si una emoción existe en el catálogo.
     *
     * @param emotion Identificador de la emoción.
     * @returns True si la emoción está registrada.
     */
    public hasEmotion(emotion: unknown): emotion is Emotion {
  
      return (
        typeof emotion === "string" &&
        Object.prototype.hasOwnProperty.call(
          this.emotions,
          emotion
        )
      );
    }
  
    /**
     * Aplica una emoción sobre una configuración de voz.
     *
     * No modifica la configuración original del personaje.
     *
     * @param voice Configuración base de la voz.
     * @param emotion Emoción que será aplicada.
     * @returns Nueva configuración de síntesis.
     */
    public applyEmotion(
      voice: NarratorConfig,
      emotion: Emotion = "neutral"
    ): NarratorConfig {
  
      if (!this.hasEmotion(emotion)) {
        throw new Error(`Unknown emotion: ${emotion}`);
      }
  
      // Conservar exactamente la configuración original
      // cuando no se requiere ninguna modificación.
      if (emotion === "neutral") {
        return { ...voice };
      }
  
      const config = this.emotions[emotion];
  
      const baseRate = this.parseValue(
        voice.rate,
        "%"
      );
  
      const basePitch = this.parseValue(
        voice.pitch,
        "Hz"
      );
  
      const finalRate =
        baseRate + config.rateOffset;
  
      const finalPitch =
        basePitch + config.pitchOffset;
  
      return {
        ...voice,
  
        rate: this.formatValue(
          finalRate,
          "%"
        ),
  
        pitch: this.formatValue(
          finalPitch,
          "Hz"
        ),
      };
    }
  
    /**
     * Convierte un parámetro de síntesis de voz
     * en su correspondiente valor numérico.
     *
     * @param value Valor original.
     * @param unit Unidad esperada.
     * @returns Valor numérico sin unidad.
     */
    private parseValue(
      value: string,
      unit: "%" | "Hz"
    ): number {
  
      const pattern = new RegExp(
        `^[+-]\\d+${unit}$`
      );
  
      if (
        typeof value !== "string" ||
        !pattern.test(value)
      ) {
        throw new Error(
          `Invalid voice parameter: ${value}`
        );
      }
  
      return Number.parseInt(value, 10);
    }
  
    /**
     * Construye un parámetro compatible con Edge TTS,
     * incluyendo su signo y unidad correspondiente.
     *
     * @param value Valor numérico.
     * @param unit Unidad del parámetro.
     * @returns Parámetro de síntesis formateado.
     */
    private formatValue(
      value: number,
      unit: "%" | "Hz"
    ): string {
  
      if (!Number.isInteger(value)) {
        throw new Error(
          `Invalid emotion parameter: ${value}`
        );
      }
  
      const sign = value >= 0 ? "+" : "";
  
      return `${sign}${value}${unit}`;
    }
  
  }