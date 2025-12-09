import pandas as pd

# Leer la tercera hoja "Disponibilidad"
df_disp = pd.read_excel('Horarios EneAbr18.xlsx', sheet_name='Disponibilidad', header=None)

print("="*60)
print("ANALIZANDO HOJA 'Disponibilidad' - EJEMPLOS DE HORARIOS")
print("="*60)

print("\nPrimeras 20 filas de la hoja:")
print(df_disp.head(20))

print("\n" + "="*60)
print("Buscando nombres de grupos en las primeras filas:")
print("="*60)

# Buscar en las primeras 5 filas
for fila_idx in range(15):
    valores = []
    for col_idx in range(min(30, len(df_disp.columns))):
        val = df_disp.iloc[fila_idx, col_idx]
        if pd.notna(val):
            val_str = str(val).strip()
            if val_str and val_str != 'nan':
                # Buscar patrones de grupos (ITI, ITIID, etc)
                if 'ITI' in val_str.upper() or '-' in val_str:
                    valores.append(f"Col{col_idx}: {val_str}")
    
    if valores:
        print(f"\nFila {fila_idx}: {', '.join(valores[:5])}")

print("\n" + "="*60)
print("Buscando bloques de horarios (grupos separados):")
print("="*60)

# Buscar columnas que podrían ser encabezados de grupos
grupos_encontrados = []
for col_idx in range(len(df_disp.columns)):
    # Revisar las primeras 10 filas de cada columna
    for fila_idx in range(10):
        val = df_disp.iloc[fila_idx, col_idx]
        if pd.notna(val):
            val_str = str(val).strip().upper()
            if 'ITI' in val_str and len(val_str) < 30:
                grupos_encontrados.append((fila_idx, col_idx, str(df_disp.iloc[fila_idx, col_idx]).strip()))

print(f"\nTotal de posibles grupos encontrados: {len(grupos_encontrados)}")
for i, (fila, col, nombre) in enumerate(grupos_encontrados, 1):
    print(f"{i}. {nombre} (fila {fila}, columna {col})")
