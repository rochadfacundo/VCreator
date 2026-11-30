import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import type {
  Subtitle,
  SubtitleConfig,
  WordTiming,
} from "../models/story";

// ======================================
// PROPIEDADES DEL COMPONENTE
// ======================================

/**
 * Propiedades necesarias para visualizar los
 * subtítulos correspondientes a una escena.
 */
type SubtitlesProps = {

  /** Bloques de subtítulos de la escena actual. */
  subtitles: Subtitle[];

  /** Configuración visual resuelta de la historia. */
  config: SubtitleConfig;
};

// ======================================
// RESALTADO DE PALABRAS
// ======================================

/**
 * Determina el color de una palabra según
 * el instante actual de reproducción y el
 * modo de visualización configurado.
 *
 * Los tiempos son relativos al inicio
 * del audio de la escena.
 *
 * @param word Palabra con sus intervalos temporales.
 * @param currentMs Instante actual en milisegundos.
 * @param config Configuración de los subtítulos.
 * @returns Color CSS correspondiente a la palabra.
 */
function getWordColor(
  word: WordTiming,
  currentMs: number,
  config: SubtitleConfig
): string {

  switch (config.mode) {

    case "progressive":

      // Una vez iniciada la pronunciación,
      // la palabra conserva su color de resaltado
      // hasta que desaparece el bloque completo.
      return currentMs >= word.startMs
        ? config.highlightColor
        : config.textColor;

    case "highlight":

      // Resaltar exclusivamente durante
      // el intervalo de pronunciación.
      return (
        currentMs >= word.startMs &&
        currentMs < word.endMs
      )
        ? config.highlightColor
        : config.textColor;

    case "classic":

    default:

      return config.textColor;
  }
}

// ======================================
// COMPONENTE DE SUBTÍTULOS
// ======================================

/**
 * Renderiza los subtítulos de una escena
 * sincronizados con su narración.
 *
 * Utiliza el fotograma actual de Remotion
 * para determinar el bloque visible y el
 * estado de resaltado de cada palabra.
 *
 * El componente no utiliza temporizadores
 * ni estados internos, garantizando que su
 * resultado dependa del fotograma renderizado.
 *
 * También admite subtítulos anteriores que
 * no contienen metadatos individuales.
 *
 * @param props Subtítulos y configuración visual.
 * @returns Bloque visible o null cuando no corresponde
 * mostrar subtítulos.
 */
export const Subtitles = ({
  subtitles,
  config,
}: SubtitlesProps) => {

  // ======================================
  // SINCRONIZACIÓN TEMPORAL
  // ======================================

  const frame = useCurrentFrame();

  const { fps } = useVideoConfig();

  const currentMs = (frame / fps) * 1000;

  // No renderizar subtítulos cuando la
  // configuración de la historia los deshabilita.
  if (!config.enabled) {
    return null;
  }

  // ======================================
  // RECUPERAR BLOQUE ACTIVO
  // ======================================

  const activeSubtitle = subtitles.find(
    subtitle =>
      currentMs >= subtitle.startMs &&
      currentMs < subtitle.endMs
  );

  if (!activeSubtitle) {
    return null;
  }

  // ======================================
  // DETERMINAR MODO DE RENDERIZADO
  // ======================================

  const words = activeSubtitle.words;

  // Utilizar el texto completo cuando el modo
  // es clásico o no existen tiempos individuales.
  const useWordHighlight =
    config.mode !== "classic" &&
    words !== undefined &&
    words.length > 0;

  // ======================================
  // RENDERIZADO
  // ======================================

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: config.paddingBottom,
      }}
    >
      <div
        style={{
          fontFamily: config.fontFamily,
          fontSize: config.fontSize,
          fontWeight: config.fontWeight,
          color: config.textColor,
          backgroundColor: config.backgroundColor,
          padding: "16px 30px",
          borderRadius: 12,
          maxWidth: "85%",
          textAlign: "center",
          lineHeight: 1.3,
        }}
      >
        {useWordHighlight && words
          ? words.map((word, index) => (

              <span
                key={index}
                style={{
                  color: getWordColor(
                    word,
                    currentMs,
                    config
                  ),
                }}
              >
                {word.text}

                {index < words.length - 1
                  ? " "
                  : ""}
              </span>

            ))
          : activeSubtitle.text}
      </div>
    </AbsoluteFill>
  );
};