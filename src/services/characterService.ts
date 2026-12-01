import type {
    CharacterConfig,
    CharacterRegistry,
  } from "../models/character";
  
  import {
    DEFAULT_CHARACTERS
  } from "../config/characters";
  
  /**
   * Servicio responsable de administrar y resolver
   * los personajes utilizados por VideoCreator.
   *
   * Centraliza el acceso a sus configuraciones,
   * evitando que los servicios de audio dependan
   * directamente del catálogo general.
   */
  export class CharacterService {
  
    /**
     * Inicializa el servicio con un catálogo de personajes.
     *
     * @param characters Catálogo utilizado por el servicio.
     * Por defecto, utiliza los personajes generales.
     */
    constructor(
      private readonly characters: CharacterRegistry =
        DEFAULT_CHARACTERS
    ) {}
  
    /**
     * Obtiene la configuración de un personaje.
     *
     * @param characterId Identificador del personaje.
     * @returns Configuración completa del personaje.
     * @throws Error Si el personaje no existe.
     */
    public getCharacter(
      characterId: string
    ): CharacterConfig {
  
      if (!this.hasCharacter(characterId)) {
        throw new Error(
          `Unknown character: ${characterId}`
        );
      }
  
      return this.characters[characterId];
    }
  
    /**
     * Determina si un personaje existe en el catálogo.
     *
     * @param characterId Identificador del personaje.
     * @returns True si el personaje está registrado.
     */
    public hasCharacter(
      characterId: string
    ): boolean {
  
      return Object.prototype.hasOwnProperty.call(
        this.characters,
        characterId
      );
    }
  
    /**
     * Obtiene los identificadores de todos los
     * personajes registrados.
     *
     * @returns Identificadores disponibles.
     */
    public getCharacterIds(): string[] {
  
      return Object.keys(this.characters);
    }
  
  }