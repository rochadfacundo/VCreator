import path from "node:path";

import type {
  SoundEffectConfig,
  ResolvedSoundEffect,
  PreparedSoundEffect,
  SoundEffectReference,
  SoundEffectTimeline,
} from "../models/soundEffect";

import {
  DEFAULT_SOUND_EFFECT,
} from "../config/soundEffects";

import { AudioService } from "./audioService";

/**
 * Responsable de resolver, validar y sincronizar
 * los efectos sonoros utilizados por VideoCreator.
 *
 * Utiliza las duraciones reales de los recursos
 * para preparar su reproducción mediante Remotion.
 */
export class SoundEffectService {

  private readonly audioService = new AudioService();

  /**
   * Resuelve los efectos asociados a una escena
   * o a una intervención verbal.
   *
   * @param effects Configuración original de los efectos.
   * @param context Contexto al que pertenecen.
   * @returns Efectos con sus valores resueltos.
   */
  public resolveEffects(
    effects: SoundEffectConfig[] | undefined,
    context: "scene" | "dialogue"
  ): ResolvedSoundEffect[] | undefined {

    if (effects === undefined) {
      return undefined;
    }

    if (!Array.isArray(effects)) {
      throw new Error(
        "Sound effects must be an array"
      );
    }

    return effects.map(effect => {

      if (!effect || typeof effect !== "object") {
        throw new Error(
          "Invalid sound effect configuration"
        );
      }

      const resolved: ResolvedSoundEffect = {
        ...effect,

        volume:
          effect.volume === undefined
            ? DEFAULT_SOUND_EFFECT.volume
            : effect.volume,

        startAt:
          effect.startAt === undefined
            ? DEFAULT_SOUND_EFFECT.startAt
            : effect.startAt,

        relativeTo:
          effect.relativeTo === undefined
            ? context === "scene"
              ? "scene-start"
              : "speech-start"
            : effect.relativeTo,
      };

      this.validateEffect(resolved, context);

      return resolved;
    });
  }

  /**
   * Prepara los efectos sonoros para su reproducción.
   *
   * Determina su posición temporal y duración efectiva
   * utilizando los metadatos reales de cada archivo.
   *
   * @param effects Efectos con configuración resuelta.
   * @param fps Fotogramas por segundo.
   * @param timeline Posiciones de la intervención verbal.
   * @returns Efectos preparados para Remotion.
   */
  public async prepareEffects(
    effects: ResolvedSoundEffect[] | undefined,
    fps: number,
    timeline?: SoundEffectTimeline
  ): Promise<PreparedSoundEffect[]> {

    const prepared: PreparedSoundEffect[] = [];

    for (const effect of effects ?? []) {

      const audioPath = path.join(
        "public",
        effect.file
      );

      const originalDuration =
        await this.audioService.getDuration(audioPath);

      // La duración configurada permite recortar
      // el recurso, pero nunca superar su duración real.
      const durationInSeconds = Math.min(
        originalDuration,
        effect.duration ?? originalDuration
      );

      const durationInFrames = Math.ceil(
        durationInSeconds * fps
      );

      const referenceFrame =
        this.resolveReferenceFrame(
          effect.relativeTo,
          timeline
        );

      const startFrame =
        referenceFrame +
        Math.round(effect.startAt * fps);

      prepared.push({
        ...effect,
        startFrame,
        durationInSeconds,
        durationInFrames,
      });
    }

    return prepared;
  }

  /**
   * Calcula el último fotograma ocupado por los efectos.
   *
   * Permite extender una escena cuando un sonido
   * continúa después de finalizar la narración.
   */
  public getEndFrame(
    effects: PreparedSoundEffect[]
  ): number {

    return effects.reduce(
      (endFrame, effect) => Math.max(
        endFrame,
        effect.startFrame + effect.durationInFrames
      ),
      0
    );
  }

  /**
   * Obtiene el fotograma correspondiente
   * a una referencia temporal.
   */
  private resolveReferenceFrame(
    reference: SoundEffectReference,
    timeline?: SoundEffectTimeline
  ): number {

    if (reference === "scene-start") {
      return 0;
    }

    if (!timeline) {
      throw new Error(
        `Sound effect reference requires a dialogue: ${reference}`
      );
    }

    switch (reference) {

      case "pause-start":
        return timeline.pauseStartFrame;

      case "speech-start":
        return timeline.speechStartFrame;

      case "speech-end":
        return timeline.speechEndFrame;

      default:
        throw new Error(
          `Unknown sound effect reference: ${reference}`
        );
    }
  }

  /**
   * Valida los recursos, parámetros de reproducción
   * y referencias temporales de un efecto sonoro.
   */
  private validateEffect(
    effect: ResolvedSoundEffect,
    context: "scene" | "dialogue"
  ): void {

    // Restringir los recursos al directorio public/sfx.
    if (
      typeof effect.file !== "string" ||
      !effect.file.startsWith("sfx/") ||
      effect.file.includes("\\") ||
      effect.file.split("/").includes("..") ||
      !/\.(mp3|wav)$/i.test(effect.file)
    ) {
      throw new Error(
        `Invalid sound effect file: ${effect.file}`
      );
    }

    if (
      !Number.isFinite(effect.volume) ||
      effect.volume < 0 ||
      effect.volume > 1
    ) {
      throw new Error(
        `Invalid sound effect volume: ${effect.volume}`
      );
    }

    if (
      !Number.isFinite(effect.startAt) ||
      effect.startAt < 0
    ) {
      throw new Error(
        `Invalid sound effect startAt: ${effect.startAt}`
      );
    }

    if (
      effect.duration !== undefined &&
      (
        !Number.isFinite(effect.duration) ||
        effect.duration <= 0
      )
    ) {
      throw new Error(
        `Invalid sound effect duration: ${effect.duration}`
      );
    }

    const supportedReferences: SoundEffectReference[] =
      context === "scene"
        ? ["scene-start"]
        : [
            "scene-start",
            "pause-start",
            "speech-start",
            "speech-end",
          ];

    if (
      !supportedReferences.includes(effect.relativeTo)
    ) {
      throw new Error(
        `Invalid sound effect reference: ${effect.relativeTo}`
      );
    }
  }

}