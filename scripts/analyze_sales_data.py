import pandas as pd
import numpy as np
from datetime import datetime
import json

# Obtener y analizar los datos de ventas
url = "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/sales_data_sample-7TWck6LSEp7j7PWR2jkbpBzQfwSC53.csv"

print("Obteniendo datos de ventas...")
df = pd.read_csv(url)

print(f"Forma del dataset: {df.shape}")
print("\nPrimeras filas:")
print(df.head())

print("\nTipos de datos:")
print(df.dtypes)

print("\nEstadísticas básicas:")
print(df.describe())

# Limpiar y procesar los datos
df['ORDERDATE'] = pd.to_datetime(df['ORDERDATE'])
df['SALES'] = pd.to_numeric(df['SALES'], errors='coerce')
df['QUANTITYORDERED'] = pd.to_numeric(df['QUANTITYORDERED'], errors='coerce')
df['PRICEEACH'] = pd.to_numeric(df['PRICEEACH'], errors='coerce')

print("\nLíneas de productos únicas:")
print(df['PRODUCTLINE'].value_counts())

print("\nVentas por país:")
print(df.groupby('COUNTRY')['SALES'].sum().sort_values(ascending=False))

print("\nVentas por año:")
print(df.groupby('YEAR_ID')['SALES'].sum().sort_values())

print("\nTop clientes por ventas:")
print(df.groupby('CUSTOMERNAME')['SALES'].sum().sort_values(ascending=False).head(10))

# Tendencia mensual de ventas
monthly_sales = df.groupby(['YEAR_ID', 'MONTH_ID'])['SALES'].sum().reset_index()
print("\nTendencia mensual de ventas:")
print(monthly_sales.head(10))

# Rendimiento por línea de producto
product_performance = df.groupby('PRODUCTLINE').agg({
    'SALES': ['sum', 'mean', 'count'],
    'QUANTITYORDERED': 'sum'
}).round(2)
print("\nRendimiento por línea de producto:")
print(product_performance)

# Análisis de flujos para Sankey
print("\nAnálisis de flujos País -> Línea de Producto:")
flows = df.groupby(['COUNTRY', 'PRODUCTLINE'])['SALES'].sum().reset_index()
print(flows.head(10))

# Análisis temporal para ribbon charts
print("\nAnálisis temporal Año -> Trimestre:")
temporal_flows = df.groupby(['YEAR_ID', 'QTR_ID'])['SALES'].sum().reset_index()
print(temporal_flows)
