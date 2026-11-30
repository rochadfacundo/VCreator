"""
Generador de narraciones y sincronización temporal de VideoCreator.

Utiliza Edge TTS para generar archivos MP3 y obtener los intervalos
temporales de cada palabra pronunciada durante una misma solicitud.

Los recursos se generan inicialmente en un directorio temporal.
Una vez validados, se trasladan a sus rutas definitivas.

Este módulo es invocado desde la capa de servicios de TypeScript.
"""

import argparse
import asyncio
import json
import math
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import TypedDict

import edge_tts


# ======================================
# CONSTANTES
# ======================================

# Edge TTS expresa sus tiempos en unidades de 100 nanosegundos.
TICKS_PER_MILLISECOND = 10_000


# ======================================
# MODELOS DE DATOS
# ======================================

class WordTiming(TypedDict):
    """
    Representa el intervalo temporal de una palabra pronunciada.

    Attributes:
        text: Palabra proporcionada por Edge TTS.
        startMs: Instante de inicio en milisegundos.
        endMs: Instante de finalización en milisegundos.
    """

    text: str
    startMs: float
    endMs: float


# ======================================
# VALIDACIONES
# ======================================

def validate_parameters(
    text: str,
    output_path: Path
) -> None:
    """
    Valida los parámetros necesarios para generar una narración.

    Args:
        text: Texto original que será narrado.
        output_path: Ruta de destino del archivo MP3.

    Raises:
        ValueError: Si el texto está vacío o la extensión
            del archivo de salida no es válida.
    """

    if not text.strip():
        raise ValueError("Narration text cannot be empty")

    if output_path.suffix.lower() != ".mp3":
        raise ValueError("Output file must have an .mp3 extension")


def validate_generated_resources(
    audio_path: Path,
    words: list[WordTiming]
) -> None:
    """
    Verifica la integridad básica de los recursos generados.

    Comprueba que exista contenido de audio y que los intervalos
    temporales sean finitos, positivos y cronológicamente ordenados.

    Args:
        audio_path: Ruta del archivo de audio temporal.
        words: Metadatos temporales obtenidos del sintetizador.

    Raises:
        RuntimeError: Si el audio está vacío o los metadatos
            temporales son inexistentes o inválidos.
    """

    if not audio_path.is_file() or audio_path.stat().st_size == 0:
        raise RuntimeError("Generated audio is empty")

    if not words:
        raise RuntimeError("No word boundaries received")

    previous_start_ms = -1.0

    for word in words:

        start_ms = word["startMs"]
        end_ms = word["endMs"]

        if (
            not word["text"].strip()
            or not math.isfinite(start_ms)
            or not math.isfinite(end_ms)
            or start_ms < 0
            or end_ms <= start_ms
            or start_ms < previous_start_ms
        ):
            raise RuntimeError(
                f"Invalid word boundary: {word}"
            )

        previous_start_ms = start_ms


# ======================================
# SÍNTESIS DE VOZ
# ======================================

async def synthesize_audio(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    audio_path: Path
) -> list[WordTiming]:
    """
    Obtiene el audio y los eventos temporales desde Edge TTS.

    Los fragmentos de audio se escriben conforme son recibidos,
    evitando almacenar el archivo MP3 completo en memoria.

    Args:
        text: Texto que será narrado.
        voice: Identificador de la voz.
        rate: Variación porcentual de velocidad.
        pitch: Variación del tono expresada en hercios.
        audio_path: Ruta temporal del archivo MP3.

    Returns:
        Lista de intervalos temporales de las palabras pronunciadas.
    """

    communicate = edge_tts.Communicate(
        text=text,
        voice=voice,
        rate=rate,
        pitch=pitch,
        boundary="WordBoundary"
    )

    words: list[WordTiming] = []

    with audio_path.open("wb") as audio:

        async for chunk in communicate.stream():

            if chunk["type"] == "audio":
                audio.write(chunk["data"])

            elif chunk["type"] == "WordBoundary":

                # Se conserva la precisión temporal del proveedor,
                # convirtiendo sus unidades a milisegundos.
                start_ms = (
                    chunk["offset"] / TICKS_PER_MILLISECOND
                )

                end_ms = (
                    chunk["offset"] + chunk["duration"]
                ) / TICKS_PER_MILLISECOND

                words.append({
                    "text": chunk["text"],
                    "startMs": start_ms,
                    "endMs": end_ms
                })

    return words


# ======================================
# PERSISTENCIA DE METADATOS
# ======================================

def save_word_timings(
    words: list[WordTiming],
    output_path: Path
) -> None:
    """
    Persiste los intervalos temporales en formato JSON.

    Mantiene los caracteres originales y la precisión numérica
    de los tiempos proporcionados por Edge TTS.

    Args:
        words: Intervalos temporales previamente validados.
        output_path: Ruta de destino del archivo JSON.

    Raises:
        OSError: Si no es posible escribir el archivo.
    """

    with output_path.open("w", encoding="utf-8") as file:

        json.dump(
            words,
            file,
            ensure_ascii=False,
            indent=2,
            allow_nan=False
        )


# ======================================
# ORQUESTACIÓN DE LA GENERACIÓN
# ======================================

async def generate_audio(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    output_path: Path
) -> None:
    """
    Coordina la generación y publicación de una narración.

    Los recursos se generan dentro de un directorio temporal
    ubicado en el mismo sistema de archivos que el destino.

    Solamente después de completar la síntesis y las validaciones
    se reemplazan los archivos definitivos.

    El directorio temporal se elimina automáticamente al finalizar
    la operación, incluso cuando ocurre una excepción controlada.

    Args:
        text: Texto original que será narrado.
        voice: Identificador de la voz utilizada.
        rate: Variación porcentual de velocidad.
        pitch: Variación del tono expresada en hercios.
        output_path: Ruta definitiva del archivo MP3.

    Raises:
        ValueError: Si los parámetros son inválidos.
        RuntimeError: Si los recursos generados son inválidos.
        OSError: Si ocurre un error de persistencia.
    """

    validate_parameters(text, output_path)

    output_path = output_path.resolve()

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    words_path = output_path.with_suffix(".words.json")

    # Utilizar el mismo sistema de archivos permite reemplazar
    # individualmente los recursos mediante operaciones atómicas.
    with TemporaryDirectory(
        prefix=".audio-generation-",
        dir=output_path.parent
    ) as temporary_directory:

        temporary_path = Path(temporary_directory)

        temporary_audio = temporary_path / output_path.name
        temporary_words = temporary_path / words_path.name

        words = await synthesize_audio(
            text=text,
            voice=voice,
            rate=rate,
            pitch=pitch,
            audio_path=temporary_audio
        )

        validate_generated_resources(
            temporary_audio,
            words
        )

        save_word_timings(
            words,
            temporary_words
        )

        # Publicar los recursos únicamente después de completar
        # satisfactoriamente la generación y las validaciones.
        temporary_audio.replace(output_path)
        temporary_words.replace(words_path)

    print(f"Audio generated: {output_path}")
    print(f"Word timings generated: {words_path}")
    print(f"Total words: {len(words)}")


# ======================================
# PUNTO DE ENTRADA
# ======================================

def main() -> None:
    """
    Procesa los argumentos recibidos desde VideoCreator.

    Delega la generación de recursos al flujo asíncrono
    encargado de comunicarse con Edge TTS.
    """

    parser = argparse.ArgumentParser(
        description="VideoCreator audio generator"
    )

    parser.add_argument(
        "--text",
        required=True,
        help="Text to be narrated"
    )

    parser.add_argument(
        "--voice",
        required=True,
        help="Edge TTS voice identifier"
    )

    parser.add_argument(
        "--rate",
        required=True,
        help="Narration speed adjustment"
    )

    parser.add_argument(
        "--pitch",
        required=True,
        help="Voice pitch adjustment"
    )

    parser.add_argument(
        "--output",
        required=True,
        help="Output MP3 file path"
    )

    args = parser.parse_args()

    asyncio.run(
        generate_audio(
            text=args.text,
            voice=args.voice,
            rate=args.rate,
            pitch=args.pitch,
            output_path=Path(args.output)
        )
    )


if __name__ == "__main__":
    main()