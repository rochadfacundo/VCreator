
import type { WordTiming } from "../models/story";

// ======================================
// SERVICIO DE ALINEACIÓN DE PALABRAS
// ======================================

/**
 * Responsable de alinear las unidades textuales
 * proporcionadas por Edge TTS con el texto original
 * de una narración.
 *
 * Contempla intervalos temporales que contienen
 * una o varias palabras consecutivas.
 *
 * Recupera la puntuación y las mayúsculas originales
 * sin modificar los tiempos de pronunciación.
 *
 * Este servicio no genera audio, no agrupa subtítulos
 * ni estima tiempos de pronunciación.
 */
export class WordAlignmentService {

  // ======================================
  // ALINEACIÓN DE PALABRAS
  // ======================================

  /**
   * Reconstruye el texto original de la narración
   * utilizando los intervalos temporales de Edge TTS.
   *
   * Cada intervalo puede corresponder a una o varias
   * palabras consecutivas del texto original.
   *
   * @param text Texto original de la narración.
   * @param timings Intervalos temporales de Edge TTS.
   * @returns Unidades textuales alineadas con sus
   * respectivos intervalos temporales originales.
   * @throws Error Si no existe una correspondencia
   * léxica válida o quedan palabras sin procesar.
   */
  public align(
    text: string,
    timings: WordTiming[]
  ): WordTiming[] {

    const originalWords = this.tokenize(text);

    const alignedWords: WordTiming[] = [];

    let originalIndex = 0;

    for (const timing of timings) {

      // Edge TTS puede agrupar varias palabras
      // dentro de un mismo intervalo temporal.
      const timingWords = this.tokenize(timing.text);

      const originalGroup = originalWords.slice(
        originalIndex,
        originalIndex + timingWords.length
      );

      if (originalGroup.length !== timingWords.length) {
        throw new Error(
          `Insufficient original words at position ${
            originalIndex + 1
          }: received "${timing.text}"`
        );
      }

      // Validar individualmente las palabras que
      // componen el intervalo temporal.
      for (let index = 0; index < timingWords.length; index++) {

        const originalWord = originalGroup[index];
        const timingWord = timingWords[index];

        const normalizedOriginal =
          this.normalize(originalWord);

        const normalizedTiming =
          this.normalize(timingWord);

        if (
          !normalizedOriginal ||
          normalizedOriginal !== normalizedTiming
        ) {
          throw new Error(
            `Word alignment mismatch at position ${
              originalIndex + index + 1
            }: expected "${originalWord}", ` +
            `received "${timingWord}"`
          );
        }
      }

      // Conservar el intervalo temporal completo
      // y recuperar la representación textual original.
      alignedWords.push({
        ...timing,
        text: originalGroup.join(" "),
      });

      originalIndex += timingWords.length;
    }

    // Verificar que la narración haya sido procesada
    // completamente, sin omitir palabras originales.
    if (originalIndex !== originalWords.length) {
      throw new Error(
        `Incomplete word alignment: processed ${
          originalIndex
        } of ${originalWords.length} words`
      );
    }

    return alignedWords;
  }

  // ======================================
  // TOKENIZACIÓN DEL TEXTO
  // ======================================

  /**
   * Divide un texto en unidades separadas por espacios,
   * conservando sus signos de puntuación.
   *
   * @param text Texto que será dividido.
   * @returns Colección ordenada de palabras.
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
   * Normaliza mayúsculas, minúsculas y variantes
   * tipográficas de apóstrofes.
   *
   * Elimina los signos de puntuación externos,
   * conservando los caracteres internos.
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
