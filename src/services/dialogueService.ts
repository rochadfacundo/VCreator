import type {
    Dialogue,
    ResolvedDialogue,
  } from "../models/dialogue";
  
  import type {
    NarratorConfig,
  } from "../models/story";
  
  import { CharacterService } from "./characterService";
  
  /**
   * Responsable de resolver las intervenciones
   * verbales de una escena.
   *
   * Centraliza la selección de voces, la validación
   * de diálogos y la asignación de rutas de audio.
   */
  export class DialogueService {
  
    private readonly characterService =
      new CharacterService();
  
    /**
     * Resuelve las intervenciones de una escena,
     * conservando su orden original.
     *
     * @param dialogues Intervenciones de la escena.
     * @param narrator Configuración del narrador.
     * @param baseAudio Ruta base del audio de la escena.
     * @returns Colección de intervenciones resueltas.
     */
    public resolveDialogues(dialogues: Dialogue[], narrator: NarratorConfig, baseAudio: string): ResolvedDialogue[] {
  
        if (!Array.isArray(dialogues) || dialogues.length === 0) {
          throw new Error(
            "Scene dialogues cannot be empty"
          );
        }
  
        return dialogues.map((dialogue, index) => {
  
          // Validar la configuración de la intervención.
          this.validateDialogue(dialogue);
  
          // Recuperar la identidad visual del personaje.
          const character =
            dialogue.speaker === "narrator"
              ? undefined
              : this.characterService.getCharacter(
                  dialogue.speaker
                );
  
          return {
            ...dialogue,
  
            voice: this.resolveVoice(
              dialogue.speaker,
              narrator
            ),
  
            audio: this.resolveAudioPath(
              baseAudio,
              index + 1
            ),
  
            // El narrador no requiere un nombre visible.
            speakerName: character?.name,
  
            // Priorizar el color particular de la intervención
            // sobre el color general del personaje.
            highlightColor:
              dialogue.highlightColor ??
              character?.highlightColor,
          };
        });
      }
  
    /**
     * Obtiene la configuración de voz correspondiente
     * al narrador o al personaje indicado.
     *
     * @param speaker Identificador del personaje.
     * @param narrator Configuración del narrador.
     * @returns Configuración de síntesis de voz.
     */
    private resolveVoice(
      speaker: string,
      narrator: NarratorConfig
    ): NarratorConfig {
  
      if (speaker === "narrator") {
        return { ...narrator };
      }
  
      const character =
        this.characterService.getCharacter(speaker);
  
      return { ...character.voice };
    }
  
    /**
     * Construye una ruta independiente para cada
     * intervención, evitando sobrescribir el audio
     * original de la escena.
     *
     * @param baseAudio Ruta base del audio.
     * @param index Número de intervención.
     * @returns Ruta relativa al directorio public.
     */
    private resolveAudioPath(
      baseAudio: string,
      index: number
    ): string {
  
      const basePath = baseAudio.replace(/\.mp3$/i, "");
  
      return `${basePath}-dialogue-${index}.mp3`;
    }
  
    /**
     * Valida la identidad, el contenido textual
     * y las pausas de una intervención.
     *
     * @param dialogue Intervención que será validada.
     * @throws Error Si contiene valores inválidos.
     */
    private validateDialogue(dialogue: Dialogue): void {
  
      if (
        !dialogue ||
        typeof dialogue.speaker !== "string" ||
        !dialogue.speaker.trim()
      ) {
        throw new Error(
          "Dialogue speaker cannot be empty"
        );
      }
  
      if (
        typeof dialogue.text !== "string" ||
        !dialogue.text.trim()
      ) {
        throw new Error(
          "Dialogue text cannot be empty"
        );
      }

    // Validar el color particular de la intervención.
    if (
        dialogue.highlightColor !== undefined &&
        (
            typeof dialogue.highlightColor !== "string" ||
            !/^#[0-9A-Fa-f]{6}$/.test(dialogue.highlightColor)
        )
        ) {
        throw new Error(
            `Invalid dialogue highlightColor: ${dialogue.highlightColor}`
        );
        }

      this.validatePause(
        dialogue.pauseBefore,
        "pauseBefore"
      );
  
      this.validatePause(
        dialogue.pauseAfter,
        "pauseAfter"
      );
    }
  
    /**
     * Comprueba que una pausa opcional represente
     * una duración finita y no negativa.
     *
     * @param value Duración en segundos.
     * @param field Nombre de la propiedad.
     */
    private validatePause(
      value: number | undefined,
      field: string
    ): void {
  
      if (value === undefined) {
        return;
      }
  
      if (!Number.isFinite(value) || value < 0) {
        throw new Error(
          `Invalid dialogue ${field}: ${value}`
        );
      }
    }
  
  }