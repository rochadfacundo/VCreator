import type { WordTiming } from "../models/story";

// ======================================
// SERVICIO DE ALINEACIÓN DE PALABRAS
// ======================================

/**
 * Responsable de alinear las palabras proporcionadas
 * por Edge TTS con el texto original de una narración.
 *
 * Recupera los signos de puntuación y las mayúsculas
 * originales sin modificar los intervalos temporales
 * obtenidos durante la síntesis de voz.
 *
 * Este servicio no genera audio, no agrupa subtítulos
 * ni estima tiempos de pronunciación.
 */
export class WordAlignmentService {

  // ======================================
  // ALINEACIÓN DE PALABRAS
  // ======================================

  /**
   * Reconstruye las palabras originales de la narración
   * utilizando los intervalos temporales de Edge TTS.
   *
   * La correspondencia se establece secuencialmente,
   * respetando el orden original de las palabras.
   *
   * Si no existe una correspondencia válida, se
   * interrumpe el procesamiento para evitar generar
   * subtítulos incorrectamente sincronizados.
   *
   * @param text Texto original de la narración.
   * @param timings Intervalos temporales proporcionados
   * por el servicio de síntesis de voz.
   * @returns Palabras originales con sus respectivos
   * signos de puntuación e intervalos temporales.
   * @throws Error Si las palabras no pueden alinearse.
   */
  public align(
    text: string,
    timings: WordTiming[]
  ): WordTiming[] {

    const originalWords = this.tokenize(text);

    if (originalWords.length !== timings.length) {
      throw new Error(
        `Word count mismatch: expected ${
          originalWords.length
        }, received ${timings.length}`
      );
    }

    return originalWords.map((originalWord, index) => {

      const timing = timings[index];

      const normalizedOriginal =
        this.normalize(originalWord);

      const normalizedTiming =
        this.normalize(timing.text);

      // La comparación normalizada permite recuperar
      // la puntuación sin alterar la identidad léxica.
      if (
        !normalizedOriginal ||
        normalizedOriginal !== normalizedTiming
      ) {
        throw new Error(
          `Word alignment mismatch at position ${index + 1}: ` +
          `expected "${originalWord}", ` +
          `received "${timing.text}"`
        );
      }

      // Conservar los intervalos temporales originales
      // y recuperar únicamente la representación textual.
      return {
        ...timing,
        text: originalWord,
      };
    });
  }

  // ======================================
  // TOKENIZACIÓN DEL TEXTO
  // ======================================

  /**
   * Divide la narración en unidades textuales,
   * conservando sus signos de puntuación.
   *
   * Los espacios consecutivos y saltos de línea
   * se consideran separadores entre palabras.
   *
   * @param text Texto original de la narración.
   * @returns Colección ordenada de palabras originales.
   * @throws Error Si el texto está vacío.
   */
  private tokenize(text: string): string[] {

    const trimmedText = text.trim();

    if (!trimmedText) {
      throw new Error(
        "Narration text cannot be empty"
      );
    }

    return trimmedText.split(/\s+/);
  }

  // ======================================
  // NORMALIZACIÓN LÉXICA
  // ======================================

  /**
   * Genera una representación comparable de una palabra.
   *
   * Normaliza las diferencias entre mayúsculas,
   * minúsculas y variantes tipográficas de apóstrofes.
   *
   * Elimina los signos de puntuación externos,
   * conservando los caracteres internos de la palabra,
   * como los apóstrofes de las contracciones inglesas.
   *
   * La normalización se utiliza exclusivamente para
   * comparar palabras y no modifica el texto mostrado.
   *
   * @param word Palabra que será normalizada.
   * @returns Representación léxica comparable.
   */
  private normalize(word: string): string {

    return word
      .normalize("NFC")
      .replace(/[‘’]/g, "'")
      .replace(/^[^\p{L}\p{N}]+/u, "")
      .replace(/[^\p{L}\p{N}]+$/u, "")
      .toLowerCase();
  }
}