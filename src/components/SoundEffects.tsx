import {
    Sequence,
    staticFile,
  } from "remotion";
  
  import { Audio } from "@remotion/media";
  
  import type {
    PreparedSoundEffect,
  } from "../models/soundEffect";
  
  /**
   * Propiedades del componente de efectos sonoros.
   */
  type SoundEffectsProps = {
  
    /** Efectos sonoros preparados de la escena. */
    effects: PreparedSoundEffect[];
  
    /** Fotograma absoluto de inicio de la escena. */
    sceneStartFrame: number;
  
    /** Identificador de la escena. */
    sceneId: number;
  };
  
  /**
   * Responsable de reproducir los efectos sonoros
   * asociados a una escena de VideoCreator.
   *
   * Cada efecto se reproduce de manera independiente,
   * permitiendo su superposición con otros sonidos,
   * narraciones, diálogos y música de fondo.
   *
   * Las posiciones y duraciones son calculadas
   * previamente por StoryService.
   */
  export const SoundEffects = ({
    effects,
    sceneStartFrame,
    sceneId,
  }: SoundEffectsProps) => {
  
    return (
      <>
        {effects.map((effect, index) => (
  
          <Sequence
            key={`sfx-${sceneId}-${index + 1}`}
            name={`SFX | Scene ${sceneId} | ${effect.file}`}
            from={
              sceneStartFrame + effect.startFrame
            }
            durationInFrames={
              effect.durationInFrames
            }
          >
            <Audio
              src={staticFile(effect.file)}
              volume={effect.volume}
            />
          </Sequence>
  
        ))}
      </>
    );
  };