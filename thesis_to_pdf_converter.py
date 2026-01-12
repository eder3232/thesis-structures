#!/usr/bin/env python3
"""
Script para convertir proyecto de tesis a PDF
Convierte archivos de código a PDF usando LaTeX y minted
"""

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import List, Dict, Set, Tuple, Any
import json
import logging

# Configuración de logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('thesis_converter.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class ThesisToPDFConverter:
    def __init__(self, project_root: str):
        self.project_root = Path(project_root)
        self.output_dir = Path("output")
        
        # Extensiones permitidas para código
        self.code_extensions = {'.tsx', '.ts', '.json', '.css'}
        
        # Extensiones de imágenes (ignoradas)
        self.image_extensions = {'.png', '.ico', '.svg', '.jpg', '.jpeg', '.gif', '.bmp'}
        
        # Archivos y carpetas a ignorar completamente
        self.ignore_patterns = {
            'node_modules', '.git', '.next', 'dist', 'build', 
            '.vscode', '.idea', '__pycache__', '.pytest_cache',
            'coverage', '.nyc_output', 'logs'
        }
        
        # Caracteres problemáticos en nombres de archivos
        self.problematic_chars = re.compile(r'[^\w\-_\.]')
        
        # Caracteres especiales en contenido que pueden causar problemas en LaTeX
        self.latex_problematic_chars = re.compile(r'[&%$#_{}~^\\]')
        
        # Configuración de LaTeX
        self.latex_config = {
            'max_file_size': '50MB',  # Límite aumentado
            'max_buffer_size': '100MB'
        }
        
        # Estructura de carpetas de salida
        self.output_steps = {
            1: "01_filtered_files",
            2: "02_tex_files", 
            3: "03_individual_pdfs",
            4: "04_hierarchy_index",
            5: "05_numbered_pdfs",
            6: "06_final_pdf"
        }
        
        self.valid_files = []
        self.file_hierarchy = {}
        
    def setup_output_directories(self):
        """Crear estructura de carpetas de salida"""
        self.output_dir.mkdir(exist_ok=True)
        
        for step_num, folder_name in self.output_steps.items():
            step_dir = self.output_dir / folder_name
            step_dir.mkdir(exist_ok=True)
            logger.info(f"Creada carpeta: {step_dir}")
    
    def is_problematic_filename(self, filename: str) -> bool:
        """Verificar si el nombre del archivo es problemático"""
        # Verificar caracteres problemáticos
        if self.problematic_chars.search(filename):
            return True
        
        # Verificar longitud excesiva
        if len(filename) > 100:
            return True
            
        # Verificar si contiene espacios
        if ' ' in filename:
            return True
            
        return False
    
    def has_problematic_content(self, file_path: Path) -> bool:
        """Verificar si el contenido del archivo tiene caracteres problemáticos"""
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read(1000)  # Leer solo los primeros 1000 caracteres
                # Solo rechazar si hay demasiados caracteres problemáticos
                problematic_count = len(self.latex_problematic_chars.findall(content))
                return problematic_count > 50  # Solo rechazar si hay más de 50 caracteres problemáticos
        except Exception:
            return True  # Si no se puede leer, considerarlo problemático
    
    def is_file_too_large(self, file_path: Path) -> bool:
        """Verificar si el archivo es demasiado grande"""
        try:
            size_mb = file_path.stat().st_size / (1024 * 1024)
            return size_mb > 10  # Límite de 10MB por archivo
        except Exception:
            return True
    
    def is_file_empty(self, file_path: Path) -> bool:
        """Verificar si el archivo está vacío"""
        try:
            return file_path.stat().st_size == 0
        except Exception:
            return True
    
    def should_ignore_path(self, path: Path) -> bool:
        """Verificar si la ruta debe ser ignorada"""
        path_parts = path.parts
        
        # Verificar patrones de ignorar
        for part in path_parts:
            if part in self.ignore_patterns:
                return True
        
        # Verificar si es archivo oculto
        if any(part.startswith('.') for part in path_parts):
            return True
            
        return False
    
    def get_file_language(self, file_path: Path) -> str:
        """Determinar el lenguaje para syntax highlighting"""
        ext = file_path.suffix.lower()
        
        language_map = {
            '.tsx': 'typescript',
            '.ts': 'typescript', 
            '.json': 'json',
            '.css': 'css'
        }
        
        return language_map.get(ext, 'text')
    
    def dfs_traverse(self, directory: Path, current_depth: int = 0) -> List[Path]:
        """Recorrido DFS del directorio"""
        files = []
        
        try:
            # Obtener todos los elementos del directorio
            items = list(directory.iterdir())
            
            # Ordenar: directorios primero, luego archivos
            items.sort(key=lambda x: (x.is_file(), x.name.lower()))
            
            for item in items:
                if self.should_ignore_path(item):
                    continue
                    
                if item.is_dir():
                    # Recursión para subdirectorios
                    subdir_files = self.dfs_traverse(item, current_depth + 1)
                    files.extend(subdir_files)
                elif item.is_file():
                    files.append(item)
                    
        except PermissionError:
            logger.warning(f"Sin permisos para acceder a: {directory}")
        except Exception as e:
            logger.error(f"Error al procesar directorio {directory}: {e}")
            
        return files
    
    def filter_valid_files(self) -> List[Path]:
        """Paso 1: Filtrar archivos válidos"""
        step_dir = self.output_dir / self.output_steps[1]
        
        # Verificar si ya se ejecutó este paso
        if (step_dir / "valid_files.json").exists():
            logger.info("Paso 1 ya ejecutado. Cargando archivos válidos...")
            with open(step_dir / "valid_files.json", 'r', encoding='utf-8') as f:
                self.valid_files = [Path(p) for p in json.load(f)]
            return self.valid_files
        
        logger.info("Iniciando Paso 1: Filtrado de archivos...")
        
        # Obtener todos los archivos con DFS
        all_files = self.dfs_traverse(self.project_root)
        
        valid_files = []
        rejected_files = {
            'problematic_filename': [],
            'problematic_content': [],
            'too_large': [],
            'empty': [],
            'wrong_extension': [],
            'image_file': []
        }
        
        for file_path in all_files:
            # Verificar si es imagen
            if file_path.suffix.lower() in self.image_extensions:
                rejected_files['image_file'].append(str(file_path))
                continue
            
            # Verificar extensión
            if file_path.suffix.lower() not in self.code_extensions:
                # Solo procesar archivos de texto plano (sin extensión o extensiones comunes)
                if file_path.suffix.lower() not in {'.md', '.txt', '.yml', '.yaml', '.xml', '.html', '.htm'}:
                    rejected_files['wrong_extension'].append(str(file_path))
                    continue
            
            # Verificar nombre problemático
            if self.is_problematic_filename(file_path.name):
                rejected_files['problematic_filename'].append(str(file_path))
                continue
            
            # Verificar si está vacío
            if self.is_file_empty(file_path):
                rejected_files['empty'].append(str(file_path))
                continue
            
            # Verificar tamaño
            if self.is_file_too_large(file_path):
                rejected_files['too_large'].append(str(file_path))
                continue
            
            # Verificar contenido problemático (solo para archivos de texto plano, no para código)
            if file_path.suffix.lower() not in self.code_extensions:
                if self.has_problematic_content(file_path):
                    rejected_files['problematic_content'].append(str(file_path))
                    continue
            
            valid_files.append(file_path)
        
        # Guardar resultados
        self.valid_files = valid_files
        
        # Guardar archivos válidos
        with open(step_dir / "valid_files.json", 'w', encoding='utf-8') as f:
            json.dump([str(f) for f in valid_files], f, indent=2, ensure_ascii=False)
        
        # Guardar archivos rechazados
        with open(step_dir / "rejected_files.json", 'w', encoding='utf-8') as f:
            json.dump(rejected_files, f, indent=2, ensure_ascii=False)
        
        # Crear reporte
        report = f"""
REPORTE DE FILTRADO DE ARCHIVOS
===============================

Archivos válidos: {len(valid_files)}
Archivos rechazados: {sum(len(files) for files in rejected_files.values())}

Desglose de rechazos:
- Nombres problemáticos: {len(rejected_files['problematic_filename'])}
- Contenido problemático: {len(rejected_files['problematic_content'])}
- Archivos muy grandes: {len(rejected_files['too_large'])}
- Archivos vacíos: {len(rejected_files['empty'])}
- Extensiones no permitidas: {len(rejected_files['wrong_extension'])}
- Archivos de imagen: {len(rejected_files['image_file'])}

Archivos válidos encontrados:
"""
        
        for i, file_path in enumerate(valid_files, 1):
            report += f"{i:3d}. {file_path}\n"
        
        with open(step_dir / "filter_report.txt", 'w', encoding='utf-8') as f:
            f.write(report)
        
        logger.info(f"Paso 1 completado. {len(valid_files)} archivos válidos encontrados.")
        logger.info(f"Reporte guardado en: {step_dir / 'filter_report.txt'}")
        
        return valid_files
    
    def generate_tex_files(self) -> List[Path]:
        """Paso 2: Generar archivos .tex"""
        step_dir = self.output_dir / self.output_steps[2]
        
        # Verificar si ya se ejecutó este paso
        if (step_dir / "tex_files.json").exists():
            logger.info("Paso 2 ya ejecutado. Cargando archivos .tex...")
            with open(step_dir / "tex_files.json", 'r', encoding='utf-8') as f:
                return [Path(p) for p in json.load(f)]
        
        logger.info("Iniciando Paso 2: Generación de archivos .tex...")
        
        if not self.valid_files:
            logger.error("No hay archivos válidos. Ejecutar Paso 1 primero.")
            return []
        
        tex_files = []
        failed_files = []
        
        for i, file_path in enumerate(self.valid_files, 1):
            try:
                logger.info(f"Procesando archivo {i}/{len(self.valid_files)}: {file_path.name}")
                
                # Leer contenido del archivo
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                
                # Determinar lenguaje
                language = self.get_file_language(file_path)
                
                # Crear nombre del archivo .tex
                relative_path = file_path.relative_to(self.project_root)
                tex_filename = f"{i:04d}_{relative_path.stem}.tex"
                tex_path = step_dir / tex_filename
                
                # Generar contenido LaTeX
                tex_content = self.generate_tex_content(file_path, content, language, i)
                
                # Guardar archivo .tex
                with open(tex_path, 'w', encoding='utf-8') as f:
                    f.write(tex_content)
                
                tex_files.append(tex_path)
                
            except Exception as e:
                logger.error(f"Error al procesar {file_path}: {e}")
                failed_files.append(str(file_path))
        
        # Guardar lista de archivos .tex generados
        with open(step_dir / "tex_files.json", 'w', encoding='utf-8') as f:
            json.dump([str(f) for f in tex_files], f, indent=2, ensure_ascii=False)
        
        # Guardar archivos fallidos
        if failed_files:
            with open(step_dir / "failed_files.json", 'w', encoding='utf-8') as f:
                json.dump(failed_files, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Paso 2 completado. {len(tex_files)} archivos .tex generados.")
        if failed_files:
            logger.warning(f"{len(failed_files)} archivos fallaron en la conversión.")
        
        return tex_files
    
    def process_long_lines(self, content: str, max_chars_per_line: int = 80) -> str:
        """Procesar líneas largas y recortarlas si es necesario"""
        lines = content.split('\n')
        processed_lines = []
        
        for line in lines:
            if len(line) <= max_chars_per_line:
                processed_lines.append(line)
            else:
                # Recortar línea larga y agregar indicador
                truncated_line = line[:max_chars_per_line-3] + "..."
                processed_lines.append(truncated_line)
                
                # Opcional: agregar continuación en línea separada
                remaining = line[max_chars_per_line-3:]
                if remaining.strip():  # Solo si hay contenido restante
                    processed_lines.append("    " + remaining)  # Indentación para continuidad
        
        return '\n'.join(processed_lines)
    
    def generate_tex_content(self, file_path: Path, content: str, language: str, file_number: int) -> str:
        """Generar contenido LaTeX para un archivo"""
        relative_path = file_path.relative_to(self.project_root)
        
        # Procesar líneas largas primero
        content = self.process_long_lines(content, max_chars_per_line=75)
        
        # NO escapar caracteres especiales aquí porque minted los maneja automáticamente
        # El paquete minted se encarga del escape de caracteres especiales dentro de \begin{minted}
        # Solo necesitamos escapar caracteres en las partes que NO están dentro de minted
        
        # Escapar guiones bajos y backslashes en nombres de archivos y rutas
        safe_filename = file_path.name.replace('_', '\\_')
        safe_relative_path = str(relative_path).replace('_', '\\_').replace('\\', '/')
        
        tex_content = f"""\\documentclass[12pt,a4paper]{{article}}
\\usepackage[utf8]{{inputenc}}
\\usepackage[spanish]{{babel}}
\\usepackage{{minted}}
\\usepackage{{geometry}}
\\usepackage{{fancyhdr}}
\\usepackage{{hyperref}}
\\usepackage{{xcolor}}

\\geometry{{margin=1.5cm}}
\\setlength{{\\headheight}}{{14.5pt}}
\\pagestyle{{fancy}}
\\fancyhf{{}}
\\fancyhead[L]{{Archivo {file_number:04d}}}
\\fancyhead[R]{{Tesis - Código Fuente}}
\\fancyfoot[C]{{\\thepage}}

\\hypersetup{{
    colorlinks=true,
    linkcolor=blue,
    urlcolor=blue
}}

\\setminted{{
    fontsize=\\footnotesize,
    breaklines=true,
    breakanywhere=true,
    frame=single,
    linenos=true,
    numbersep=3pt,
    tabsize=2,
    xleftmargin=5pt,
    xrightmargin=5pt
}}

\\begin{{document}}

\\section{{Información del Archivo}}
\\begin{{itemize}}
    \\item \\textbf{{Nombre:}} {safe_filename}
    \\item \\textbf{{Ruta:}} \\texttt{{{safe_relative_path}}}
    \\item \\textbf{{Tipo:}} {language}
    \\item \\textbf{{Número:}} {file_number:04d}
\\end{{itemize}}

\\section{{Contenido del Archivo}}
\\begin{{minted}}[breaklines,breakanywhere,fontsize=\\footnotesize]{{{language}}}
{content}
\\end{{minted}}

\\end{{document}}
"""
        return tex_content
    
    def compile_individual_pdfs(self, tex_files: List[Path]) -> List[Path]:
        """Paso 3: Compilar PDFs individuales"""
        step_dir = self.output_dir / self.output_steps[3]
        
        # Verificar si ya se ejecutó este paso
        if (step_dir / "compiled_pdfs.json").exists():
            logger.info("Paso 3 ya ejecutado. Cargando PDFs compilados...")
            with open(step_dir / "compiled_pdfs.json", 'r', encoding='utf-8') as f:
                return [Path(p) for p in json.load(f)]
        
        logger.info("Iniciando Paso 3: Compilación de PDFs individuales...")
        
        if not tex_files:
            logger.error("No hay archivos .tex. Ejecutar Paso 2 primero.")
            return []
        
        compiled_pdfs = []
        failed_compilations = []
        
        for i, tex_file in enumerate(tex_files, 1):
            try:
                logger.info(f"Compilando PDF {i}/{len(tex_files)}: {tex_file.name}")
                
                # Cambiar al directorio del archivo .tex
                tex_dir = tex_file.parent
                pdf_name = tex_file.stem + '.pdf'
                pdf_path = step_dir / pdf_name
                
                # Comando de compilación con latexmk y configuración para minted
                cmd = [
                    'latexmk',
                    '-pdf',
                    '-interaction=nonstopmode',
                    '-shell-escape',  # Necesario para minted
                    '-outdir=' + str(step_dir.absolute()),
                    str(tex_file.absolute())
                ]
                
                # Ejecutar compilación
                result = subprocess.run(
                    cmd,
                    capture_output=True,
                    text=True,
                    cwd=tex_dir,
                    timeout=300  # 5 minutos de timeout
                )
                
                if result.returncode == 0 and pdf_path.exists():
                    compiled_pdfs.append(pdf_path)
                    logger.info(f"PDF compilado exitosamente: {pdf_name}")
                else:
                    logger.error(f"Error al compilar {tex_file.name}: {result.stderr}")
                    failed_compilations.append({
                        'tex_file': str(tex_file),
                        'error': result.stderr
                    })
                
            except subprocess.TimeoutExpired:
                logger.error(f"Timeout al compilar {tex_file.name}")
                failed_compilations.append({
                    'tex_file': str(tex_file),
                    'error': 'Timeout'
                })
            except Exception as e:
                logger.error(f"Error inesperado al compilar {tex_file.name}: {e}")
                failed_compilations.append({
                    'tex_file': str(tex_file),
                    'error': str(e)
                })
        
        # Guardar lista de PDFs compilados
        with open(step_dir / "compiled_pdfs.json", 'w', encoding='utf-8') as f:
            json.dump([str(f) for f in compiled_pdfs], f, indent=2, ensure_ascii=False)
        
        # Guardar compilaciones fallidas
        if failed_compilations:
            with open(step_dir / "failed_compilations.json", 'w', encoding='utf-8') as f:
                json.dump(failed_compilations, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Paso 3 completado. {len(compiled_pdfs)} PDFs compilados exitosamente.")
        if failed_compilations:
            logger.warning(f"{len(failed_compilations)} compilaciones fallaron.")
        
        return compiled_pdfs
    
    def create_hierarchy_index(self) -> Dict:
        """Paso 4: Crear índice jerárquico"""
        step_dir = self.output_dir / self.output_steps[4]
        
        # Verificar si ya se ejecutó este paso
        if (step_dir / "hierarchy_index.json").exists():
            logger.info("Paso 4 ya ejecutado. Cargando índice jerárquico...")
            with open(step_dir / "hierarchy_index.json", 'r', encoding='utf-8') as f:
                return json.load(f)
        
        logger.info("Iniciando Paso 4: Creación de índice jerárquico...")
        
        # Verificar que el Paso 3 esté completo
        step3_dir = self.output_dir / "03_individual_pdfs"
        if not step3_dir.exists():
            logger.error("Paso 3 no completado. No existe la carpeta 03_individual_pdfs")
            return {}
        
        # Obtener lista de PDFs del paso 3
        pdf_files = sorted(step3_dir.glob("*.pdf"))
        if not pdf_files:
            logger.error("No hay PDFs en el Paso 3")
            return {}
        
        logger.info(f"Encontrados {len(pdf_files)} PDFs en el Paso 3")
        
        # Crear directorio del paso 4
        step_dir.mkdir(parents=True, exist_ok=True)
        
        # Generar índice jerárquico basado en los PDFs
        hierarchy_data = self.build_hierarchy_from_pdfs(pdf_files)
        
        # Guardar índice en JSON
        with open(step_dir / "hierarchy_index.json", 'w', encoding='utf-8') as f:
            json.dump(hierarchy_data, f, indent=2, ensure_ascii=False)
        
        # Guardar índice en texto
        with open(step_dir / "hierarchy_index.txt", 'w', encoding='utf-8') as f:
            f.write(self.format_hierarchy_text(hierarchy_data))
        
        logger.info(f"Paso 4 completado. Índice jerárquico generado con {len(pdf_files)} archivos")
        
        return hierarchy_data
    
    def build_hierarchy_from_pdfs(self, pdf_files: List[Path]) -> Dict:
        """Construir jerarquía a partir de los nombres de archivos PDF"""
        hierarchy = {
            "total_files": len(pdf_files),
            "structure": {},
            "file_list": []
        }
        
        for pdf_file in pdf_files:
            # Extraer información del nombre del archivo
            # Formato: 0001_filename.pdf
            filename = pdf_file.stem
            parts = filename.split('_', 1)
            
            if len(parts) >= 2:
                file_number = parts[0]
                original_name = parts[1]
                
                # Simular estructura de directorios basada en el nombre
                # Esto es una aproximación ya que no tenemos la ruta original
                file_info = {
                    "number": file_number,
                    "name": original_name,
                    "pdf_path": str(pdf_file.relative_to(self.output_dir)),
                    "type": "file"
                }
                
                hierarchy["file_list"].append(file_info)
                
                # Agrupar por tipo de archivo para la estructura
                file_ext = Path(original_name).suffix.lower()
                if file_ext not in hierarchy["structure"]:
                    hierarchy["structure"][file_ext] = []
                hierarchy["structure"][file_ext].append(file_info)
        
        return hierarchy
    
    def format_hierarchy_text(self, hierarchy_data: Dict) -> str:
        """Formatear jerarquía como texto legible"""
        lines = []
        lines.append("ÍNDICE JERÁRQUICO DE ARCHIVOS")
        lines.append("=" * 50)
        lines.append(f"Total de archivos: {hierarchy_data['total_files']}")
        lines.append("")
        
        # Agrupar por tipo de archivo
        for file_type, files in hierarchy_data["structure"].items():
            lines.append(f"\n{file_type.upper()} ({len(files)} archivos):")
            lines.append("-" * 30)
            
            for file_info in sorted(files, key=lambda x: x["number"]):
                lines.append(f"  {file_info['number']}: {file_info['name']}")
        
        # Lista completa numerada
        lines.append(f"\n\nLISTA COMPLETA NUMERADA:")
        lines.append("=" * 50)
        for file_info in sorted(hierarchy_data["file_list"], key=lambda x: x["number"]):
            lines.append(f"{file_info['number']}: {file_info['name']}")
        
        return "\n".join(lines)
    
    def assign_numbering(self, compiled_pdfs: List[Path], hierarchy: Dict) -> List[Path]:
        """Paso 5: Asignar numeración a los PDFs"""
        step_dir = self.output_dir / self.output_steps[5]
        
        # Verificar si ya se ejecutó este paso
        if (step_dir / "numbered_files.json").exists():
            logger.info("Paso 5 ya ejecutado. Cargando archivos numerados...")
            with open(step_dir / "numbered_files.json", 'r', encoding='utf-8') as f:
                return [Path(p) for p in json.load(f)]
        
        logger.info("Iniciando Paso 5: Asignación de numeración...")
        
        # Obtener PDFs del paso 3
        step3_dir = self.output_dir / "03_individual_pdfs"
        if not step3_dir.exists():
            logger.error("Paso 3 no completado. No existe la carpeta 03_individual_pdfs")
            return []
        
        pdf_files = sorted(step3_dir.glob("*.pdf"))
        if not pdf_files:
            logger.error("No hay PDFs en el Paso 3")
            return []
        
        # Crear directorio del paso 5
        step_dir.mkdir(parents=True, exist_ok=True)
        
        numbered_files = []
        
        for i, pdf_file in enumerate(pdf_files, 1):
            # Crear nombre numerado
            new_name = f"{i:04d}_{pdf_file.name}"
            new_path = step_dir / new_name
            
            # Copiar archivo con nuevo nombre
            shutil.copy2(pdf_file, new_path)
            numbered_files.append(new_path)
            
            if i % 50 == 0:  # Log cada 50 archivos
                logger.info(f"Numerados {i}/{len(pdf_files)} archivos")
        
        # Guardar lista de archivos numerados
        with open(step_dir / "numbered_files.json", 'w', encoding='utf-8') as f:
            json.dump([str(f) for f in numbered_files], f, indent=2, ensure_ascii=False)
        
        # Crear índice numerado
        index_content = self.generate_numbered_index_simple(numbered_files)
        with open(step_dir / "numbered_index.txt", 'w', encoding='utf-8') as f:
            f.write(index_content)
        
        logger.info(f"Paso 5 completado. {len(numbered_files)} archivos numerados")
        
        return numbered_files
    
    def generate_numbered_index_simple(self, numbered_files: List[Path]) -> str:
        """Generar índice numerado simple"""
        content = "ÍNDICE NUMERADO DE ARCHIVOS\n"
        content += "=" * 50 + "\n\n"
        
        for i, file_path in enumerate(numbered_files, 1):
            filename = file_path.name
            # Extraer nombre original del archivo
            parts = filename.split('_', 1)
            original_name = parts[1] if len(parts) > 1 else filename
            
            content += f"{i:04d}. {original_name}\n"
            content += f"     PDF: {file_path.name}\n\n"
        
        content += "\n" + "=" * 50 + "\n"
        content += f"Total de archivos: {len(numbered_files)}\n"
        
        return content
    
    def generate_final_pdf(self, numbered_files: List[Dict]) -> Path:
        """Paso 6: Generar PDF final consolidado"""
        step_dir = self.output_dir / self.output_steps[6]
        
        # Verificar si ya se ejecutó este paso
        final_pdf = step_dir / "tesis_codigo_fuente.pdf"
        if final_pdf.exists():
            logger.info("Paso 6 ya ejecutado. PDF final ya existe.")
            return final_pdf
        
        logger.info("Iniciando Paso 6: Generación de PDF final...")
        
        if not numbered_files:
            logger.error("No hay archivos numerados. Ejecutar Paso 5 primero.")
            return None
        
        try:
            # Crear archivo LaTeX principal
            main_tex = step_dir / "main.tex"
            main_content = self.generate_main_tex(numbered_files)
            
            with open(main_tex, 'w', encoding='utf-8') as f:
                f.write(main_content)
            
            # Compilar PDF final con latexmk y configuración para minted
            cmd = [
                'latexmk',
                '-pdf',
                '-interaction=nonstopmode',
                '-shell-escape',  # Necesario para minted
                '-outdir=' + str(step_dir.absolute()),
                str(main_tex.absolute())
            ]
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                cwd=step_dir,
                timeout=600  # 10 minutos de timeout
            )
            
            if result.returncode == 0 and final_pdf.exists():
                logger.info(f"PDF final generado exitosamente: {final_pdf}")
                return final_pdf
            else:
                logger.error(f"Error al generar PDF final: {result.stderr}")
                return None
                
        except Exception as e:
            logger.error(f"Error inesperado al generar PDF final: {e}")
            return None
    
    def generate_main_tex_simple(self, numbered_files: List[Path]) -> str:
        """Generar contenido LaTeX principal"""
        step6_dir = self.output_dir / self.output_steps[6]
        
        content = f"""\\documentclass[12pt,a4paper]{{article}}
\\usepackage[utf8]{{inputenc}}
\\usepackage[spanish]{{babel}}
\\usepackage{{pdfpages}}
\\usepackage{{geometry}}
\\usepackage{{fancyhdr}}

\\geometry{{margin=2cm}}
\\setlength{{\\headheight}}{{14.5pt}}
\\pagestyle{{fancy}}
\\fancyhf{{}}
\\fancyhead[L]{{Anexo - Código Fuente de Tesis}}
\\fancyhead[R]{{Total: {len(numbered_files)} archivos}}
\\fancyfoot[C]{{\\thepage}}

\\begin{{document}}

\\title{{Anexo: Código Fuente de Tesis}}
\\author{{Generado automáticamente}}
\\date{{\\today}}
\\maketitle

\\section{{Resumen}}
Este anexo contiene el código fuente completo de la tesis, organizado en {len(numbered_files)} archivos.
Los archivos están numerados secuencialmente y organizados por tipo.

\\section{{Archivos Incluidos}}
"""
        
        # Agregar cada archivo PDF
        for i, pdf_file in enumerate(numbered_files, 1):
            filename = pdf_file.name
            # Extraer nombre original del archivo
            parts = filename.split('_', 1)
            original_name = parts[1] if len(parts) > 1 else filename
            
            content += f"""
\\subsection{{Archivo {i:04d}: {original_name}}}
\\includepdf[pages=-]{{{pdf_file}}}
"""
        
        content += """
\\end{{document}}
"""
        return content
    
    def get_pdf_pages(self, pdf_path: Path) -> int:
        """Obtener número de páginas de un PDF"""
        try:
            # Usar pdftk si está disponible, o una aproximación simple
            cmd = ['pdftk', str(pdf_path), 'dump_data']
            result = subprocess.run(cmd, capture_output=True, text=True, check=False)
            if result.returncode == 0:
                for line in result.stdout.split('\\n'):
                    if line.startswith('NumberOfPages:'):
                        return int(line.split(':')[1].strip())
        except:
            pass
        return 0  # Valor por defecto si no se puede determinar
    
    def run_all_steps(self):
        """Ejecutar todos los pasos del proceso"""
        logger.info("Iniciando proceso completo de conversión...")
        
        try:
            # Configurar directorios
            self.setup_output_directories()
            
            # Paso 1: Filtrar archivos
            self.filter_valid_files()
            
            # Paso 2: Generar archivos .tex
            tex_files = self.generate_tex_files()
            
            # Paso 3: Compilar PDFs individuales
            compiled_pdfs = self.compile_individual_pdfs(tex_files)
            
            # Paso 4: Crear índice jerárquico
            hierarchy = self.create_hierarchy_index()
            
            # Paso 5: Asignar numeración
            numbered_files = self.assign_numbering(compiled_pdfs, hierarchy)
            
            # Paso 6: Generar PDF final
            final_pdf = self.generate_final_pdf(numbered_files)
            
            if final_pdf:
                logger.info(f"¡Proceso completado exitosamente!")
                logger.info(f"PDF final generado: {final_pdf}")
            else:
                logger.error("El proceso falló en la generación del PDF final.")
                
        except Exception as e:
            logger.error(f"Error durante el proceso: {e}")
            raise

def main():
    """Función principal"""
    if len(sys.argv) != 2:
        print("Uso: python thesis_to_pdf_converter.py <ruta_del_proyecto>")
        sys.exit(1)
    
    project_root = sys.argv[1]
    
    if not os.path.exists(project_root):
        print(f"Error: La ruta {project_root} no existe.")
        sys.exit(1)
    
    converter = ThesisToPDFConverter(project_root)
    
    try:
        converter.run_all_steps()
    except KeyboardInterrupt:
        logger.info("Proceso interrumpido por el usuario.")
    except Exception as e:
        logger.error(f"Error fatal: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
