import { Composition } from "remotion";

import { MyComposition } from "./Composition";

import type { PreparedStory } from "./models/story";

import {
  DEFAULT_LANGUAGE,
  DEFAULT_FORMAT,
  DEFAULT_VIDEO_FORMATS,
  DEFAULT_NARRATOR,
  DEFAULT_SUBTITLES,
} from "./config/defaults";

import "./styles/fonts.css";

// ======================================
// HISTORIA PREDETERMINADA
// ======================================

/**
 * Historia inicial utilizada por Remotion Studio.
 *
 * Permite registrar la composición sin necesidad
 * de cargar previamente una historia procesada.
 *
 * Utiliza los valores generales de VideoCreator
 * para evitar duplicar configuraciones y mantener
 * una única fuente de configuración predeterminada.
 */
const defaultStory: PreparedStory = {

  id: "default",

  title: "VideoCreator",

  language: DEFAULT_LANGUAGE,

  format: DEFAULT_FORMAT,

  video: {
    ...DEFAULT_VIDEO_FORMATS[DEFAULT_FORMAT],
  },

  narrator: {
    ...DEFAULT_NARRATOR,
  },

  subtitles: {
    ...DEFAULT_SUBTITLES,
  },

  scenes: [],

  totalDurationInFrames:
    DEFAULT_VIDEO_FORMATS[DEFAULT_FORMAT].fps,
};

// ======================================
// REGISTRO DE COMPOSICIONES
// ======================================

/**
 * Componente raíz de Remotion.
 *
 * Registra la composición principal de VideoCreator
 * y permite adaptar dinámicamente sus dimensiones,
 * duración y frecuencia de fotogramas según la
 * historia que se desea renderizar.
 */
export const RemotionRoot = () => {

  return (
    <Composition
      id="StoryVideo"
      component={MyComposition}
      durationInFrames={defaultStory.totalDurationInFrames}
      fps={defaultStory.video.fps}
      width={defaultStory.video.width}
      height={defaultStory.video.height}
      defaultProps={{
        story: defaultStory,
      }}
      calculateMetadata={({ props }) => {

        // Obtener la historia proporcionada
        // durante la previsualización o renderizado.
        const currentStory = props.story;

        // Adaptar las propiedades de la composición
        // a la configuración real de la historia.
        return {
          durationInFrames:
            currentStory.totalDurationInFrames,

          fps: currentStory.video.fps,

          width: currentStory.video.width,

          height: currentStory.video.height,
        };
      }}
    />
  );
};