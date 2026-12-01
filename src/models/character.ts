import type { NarratorConfig } from "./story";

/**
 * Representa un personaje reutilizable dentro
 * de las historias de VideoCreator.
 *
 * Centraliza su identidad, configuración de voz
 * y apariencia particular de los subtítulos.
 */
export interface CharacterConfig {

  /** Nombre visible del personaje. */
  name: string;

  /** Configuración utilizada para sintetizar su voz. */
  voice: NarratorConfig;

  /** Color de resaltado de sus subtítulos. */
  highlightColor: string;
}

/**
 * Catálogo de personajes identificados mediante
 * una clave única y reutilizable entre historias.
 */
export type CharacterRegistry = Record<
  string,
  CharacterConfig
>;