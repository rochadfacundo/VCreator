import {
  AbsoluteFill,
  Sequence,
  staticFile,
  interpolate,
  useCurrentFrame,
  Easing,
} from "remotion";
import {
  DEFAULT_OUTRO_TRANSITION_SECONDS,
} from "./config/defaults";

import { SoundEffects } from "./components/SoundEffects";

import { Audio } from "@remotion/media";

import type { PreparedStory } from "./models/story";

import { Subtitles } from "./components/Subtitles";
import { AnimatedImage } from "./components/AnimatedImage";
import { SceneTransition } from "./components/SceneTransition";
import { BackgroundMusic } from "./components/BackgroundMusic";
import { TitleCard } from "./components/TitleCard";

import { resolveVisualConfig } from "./utils/visualConfig";

import {
  getTitleCardDurationInFrames,
} from "./utils/titleCardConfig";

// ======================================
// PROPIEDADES
// ======================================

export type StoryCompositionProps = {
  story: PreparedStory;
};

// ======================================
// COMPOSICIÓN PRINCIPAL
// ======================================

/**
 * Composición audiovisual principal de VideoCreator.
 *
 * Integra las imágenes, transiciones, narración,
 * subtítulos, música y pantallas opcionales de
 * introducción y cierre.
 *
 * Las posiciones temporales de las escenas son
 * determinadas previamente por StoryService.
 */
export const MyComposition = ({
  story,
}: StoryCompositionProps) => {

  const frame = useCurrentFrame();
  const fps = story.video.fps;

  // ======================================
  // CONFIGURACIÓN DE INTRO Y OUTRO
  // ======================================

  const introDurationInFrames =
    getTitleCardDurationInFrames(story.intro, fps);

  const outroDurationInFrames =
    getTitleCardDurationInFrames(story.outro, fps);

  const outroStartFrame =
    story.totalDurationInFrames - outroDurationInFrames;

  // ======================================
  // CONFIGURACIÓN VISUAL DE LAS ESCENAS
  // ======================================

  const visualScenes = story.scenes.map((scene, index) => {

    const visual = resolveVisualConfig(
      story.visual,
      scene.visual
    );

    const requestedTransitionFrames = Math.round(
      visual.transition.durationInSeconds * fps
    );

    const transitionFrames =
      index === 0 || visual.transition.type === "none"
        ? 0
        : Math.max(
            0,
            Math.min(
              requestedTransitionFrames,
              scene.durationInFrames - 1
            )
          );

    return {
      scene,
      visual,
      transitionFrames,
    };
  });

  // ======================================
  // FUNDIDO FINAL DE LA HISTORIA
  // ======================================

  const lastScene =
    story.scenes[story.scenes.length - 1];

  // Si existe un outro, la última escena se desvanece
  // progresivamente antes de mostrar la pantalla final.
  const outroTransitionFrames =
    outroDurationInFrames > 0 && lastScene
      ? Math.max(
          0,
          Math.min(
            Math.round(DEFAULT_OUTRO_TRANSITION_SECONDS * fps),
            lastScene.durationInFrames - 1
          )
        )
      : 0;

  const outroTransitionOpacity = outroTransitionFrames > 0 ? interpolate(frame,
          [
            outroStartFrame - outroTransitionFrames,
            outroStartFrame - 1,
          ].map((value, index) =>
            index === 0 && outroTransitionFrames === 1
              ? value - 1
              : value
          ),
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.inOut(Easing.sin),
          }
        )
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>

      {/* ====================================== */}
      {/* CAPA 1: PANTALLA DE INTRODUCCIÓN */}
      {/* ====================================== */}

      {story.intro && introDurationInFrames > 0 && (
        <Sequence
          name="Intro"
          from={0}
          durationInFrames={introDurationInFrames}
        >
          <TitleCard config={story.intro} />
        </Sequence>
      )}

      {/* ====================================== */}
      {/* CAPA 2: IMÁGENES Y TRANSICIONES */}
      {/* ====================================== */}

      {visualScenes.map((item, index) => {

        const {
          scene,
          visual,
          transitionFrames,
        } = item;

        const nextTransitionFrames =
          visualScenes[index + 1]?.transitionFrames ?? 0;

        return (
          <Sequence
            key={`image-${scene.id}`}
            name={`Image ${scene.id}`}
            from={scene.startFrame}
            durationInFrames={
              scene.durationInFrames + nextTransitionFrames
            }
          >
            <SceneTransition
              transitionFrames={transitionFrames}
              isFirstScene={index === 0}
              type={visual.transition.type}
            >
              <AnimatedImage
                image={scene.image}
                durationInFrames={scene.durationInFrames}
                sceneId={scene.id}
                visual={visual}
              />
            </SceneTransition>
          </Sequence>
        );
      })}

      {/* ====================================== */}
      {/* CAPA 3: NARRACIÓN Y DIÁLOGOS */}
      {/* ====================================== */}

      {story.scenes.map((scene) => {

      // Escenas con múltiples intervenciones verbales.
      // Cada audio se reproduce de manera independiente,
      // respetando su posición temporal dentro de la escena.
      if (scene.dialogues !== undefined) {

        return scene.dialogues.map((dialogue, index) => (

          <Sequence
            key={`audio-${scene.id}-dialogue-${index + 1}`}
            name={`Scene ${scene.id} | ${dialogue.speaker}`}
            from={scene.startFrame + dialogue.startFrame}
            durationInFrames={dialogue.durationInFrames}
          >
            <Audio src={staticFile(dialogue.audio)} />
          </Sequence>

        ));
      }

      // Narración tradicional.
      // Conserva el comportamiento de las historias anteriores.
      return (
        <Sequence
          key={`audio-${scene.id}`}
          name={`Audio ${scene.id}`}
          from={scene.startFrame}
          durationInFrames={scene.durationInFrames}
        >
          <Audio src={staticFile(scene.audio)} />
        </Sequence>
      );

      })}

      {/* ====================================== */}
      {/* CAPA 4: FUNDIDO HACIA EL OUTRO */}
      {/* ====================================== */}

      {outroTransitionFrames > 0 &&
        frame >= outroStartFrame - outroTransitionFrames &&
        frame < outroStartFrame && (
          <AbsoluteFill
            style={{
              backgroundColor: "black",
              opacity: outroTransitionOpacity,
            }}
          />
        )}

      {/* ====================================== */}
      {/* CAPA 5: SUBTÍTULOS */}
      {/* ====================================== */}

      {/* Cada secuencia utiliza tiempos relativos
          al inicio de su escena, permitiendo sincronizar
          las palabras con el audio correspondiente. */}

      {story.subtitles.enabled &&
        story.scenes.map((scene) => (
          <Sequence
            key={`subtitles-${scene.id}`}
            name={`Subtitles ${scene.id}`}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
          >
            <Subtitles
              subtitles={scene.subtitles}
              config={story.subtitles}
            />
          </Sequence>
        ))}

      {/* ====================================== */}
      {/* CAPA 6: PANTALLA DE CIERRE */}
      {/* ====================================== */}

      {story.outro && outroDurationInFrames > 0 && (
        <Sequence
          name="Outro"
          from={outroStartFrame}
          durationInFrames={outroDurationInFrames}
        >
          <TitleCard config={story.outro} />
        </Sequence>
      )}

      {/* ====================================== */}
      {/* CAPA 7: MÚSICA DE FONDO */}
      {/* ====================================== */}

      {story.music && (
        <BackgroundMusic music={story.music} />
      )}

      {/* ====================================== */}
      {/* CAPA 8: EFECTOS SONOROS (SFX) */}
      {/* ====================================== */}

      {story.scenes.map(scene => (

        <SoundEffects
          key={`sfx-scene-${scene.id}`}
          sceneId={scene.id}
          sceneStartFrame={scene.startFrame}
          effects={scene.soundEffects ?? []}
        />

      ))}

    </AbsoluteFill>
  );
};