import type { TitleCardConfig } from "../models/story";

/**
 * Calcula la duración en frames de una pantalla
 * de introducción o cierre.
 *
 * Retorna cero si la pantalla no está configurada,
 * está deshabilitada o tiene una duración inválida.
 *
 * @param config Configuración de la pantalla.
 * @param fps Cantidad de frames por segundo.
 * @returns Duración efectiva en frames.
 */
export function getTitleCardDurationInFrames(
  config: TitleCardConfig | undefined,
  fps: number
): number {

  if (!config?.enabled) {
    return 0;
  }

  if (
    !Number.isFinite(config.durationInSeconds) ||
    config.durationInSeconds <= 0 ||
    !Number.isFinite(fps) ||
    fps <= 0
  ) {
    return 0;
  }

  return Math.ceil(
    config.durationInSeconds * fps
  );
}