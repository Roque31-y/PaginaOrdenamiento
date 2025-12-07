from setuptools import setup, Extension
from Cython.Build import cythonize
import numpy

extensions = [
    Extension(
        "backtracking",
        ["backtracking.pyx"],
        language="c++",
        extra_compile_args=["-O3", "-march=native"],
    )
]

setup(
    name="ScheduleBacktracking",
    ext_modules=cythonize(extensions, compiler_directives={'language_level': "3"}),
    include_dirs=[numpy.get_include()],
)
