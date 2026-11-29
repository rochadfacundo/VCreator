import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";

import { TitleCardConfig } from "../models/story";
import { getTitleCardDurationInFrames } from "../utils/titleCardConfig";

// ======================================
// PROPIEDADES DEL COMPONENTE
// ======================================

interface TitleCardProps {
  config: TitleCardConfig;
}

// ======================================
// COMPONENTE DE PRESENTACIÓN Y CIERRE
// ======================================

/**
 * Renderiza una pantalla de introducción o cierre.
 *
 * Permite mostrar un título y un subtítulo opcional,
 * con colores personalizados y efectos de aparición
 * y desaparición gradual.
 *
 * El componente es independiente de las escenas,
 * la narración y la música de la historia.
 *
 * @param config Configuración visual de la pantalla.
 */
export const TitleCard: React.FC<TitleCardProps> = ({
  config,
}) => {
  const frame = useCurrentFrame();

  const {
    fps,
    width,
    height,
  } = useVideoConfig();
  
  // Duración específica de la pantalla,
  // independiente de la duración total del video.
  const durationInFrames = getTitleCardDurationInFrames(config, fps);
  // ======================================
  // CONFIGURACIÓN VISUAL
  // ======================================

  const backgroundColor =
    config.backgroundColor ?? "#000000";

  const textColor =
    config.textColor ?? "#FFFFFF";

  const subtitleColor =
    config.subtitleColor ?? "#CCCCCC";

  // ======================================
  // DURACIÓN DE LOS EFECTOS
  // ======================================

  // Limita los fundidos a la mitad de la duración
  // para evitar que ambos efectos se superpongan.
  const maxFadeFrames = Math.floor(
    (durationInFrames - 1) / 2
  );

  const fadeInFrames = Math.max(
    0,
    Math.min(
      Math.round((config.fadeInSeconds ?? 1) * fps),
      maxFadeFrames
    )
  );

  const fadeOutFrames = Math.max(
    0,
    Math.min(
      Math.round((config.fadeOutSeconds ?? 1) * fps),
      maxFadeFrames
    )
  );

  // ======================================
  // ANIMACIÓN DE ENTRADA
  // ======================================

  const fadeInOpacity =
    fadeInFrames > 0
      ? interpolate(
          frame,
          [0, fadeInFrames],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.inOut(Easing.sin),
          }
        )
      : 1;

  // ======================================
  // ANIMACIÓN DE SALIDA
  // ======================================

  const fadeOutOpacity =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [
            durationInFrames - 1 - fadeOutFrames,
            durationInFrames - 1,
          ],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.inOut(Easing.sin),
          }
        )
      : 1;

  const opacity = Math.min(
    fadeInOpacity,
    fadeOutOpacity
  );

  // ======================================
  // TIPOGRAFÍA RESPONSIVA
  // ======================================

  // Utiliza la dimensión menor del video para
  // adaptarse a formatos horizontales y verticales.
  const baseSize = Math.min(width, height);

  const titleFontSize = baseSize * 0.065;
  const subtitleFontSize = baseSize * 0.038;

  // ======================================
  // RENDERIZADO
  // ======================================

  if (!config.enabled || durationInFrames <= 0) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        justifyContent: "center",
        alignItems: "center",
        padding: "8%",
        boxSizing: "border-box",
        fontFamily: "Nunito, sans-serif",
      }}
    >
      <div
        style={{
          opacity,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          width: "100%",
          gap: baseSize * 0.025,
        }}
      >
        {/* Título principal */}
        <div
          style={{
            color: textColor,
            fontSize: titleFontSize,
            fontWeight: 600,
            lineHeight: 1.2,
            overflowWrap: "break-word",
            maxWidth: "100%",
          }}
        >
          {config.text}
        </div>

        {/* Subtítulo opcional */}
        {config.subtitle && (
          <div
            style={{
              color: subtitleColor,
              fontSize: subtitleFontSize,
              fontWeight: 600,
              lineHeight: 1.3,
              overflowWrap: "break-word",
              maxWidth: "100%",
            }}
          >
            {config.subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};