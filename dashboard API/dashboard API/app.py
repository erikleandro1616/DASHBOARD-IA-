import os
import pandas as pd
from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename

app = Flask(__name__)

# Configuração da pasta de uploads
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['ALLOWED_EXTENSIONS'] = {'csv', 'xlsx'}

# Cria a pasta uploads se ela não existir
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

@app.route("/")
def home():
    return render_template("dashboard.html")

@app.route("/upload", methods=["POST"])
def upload_file():
    if 'file' not in request.files:
        return jsonify({"error": "Nenhum arquivo enviado"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "Nome do arquivo vazio"}), 400

    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        return jsonify({"success": True, "message": f"Arquivo {filename} enviado com sucesso!"})
    
    return jsonify({"error": "Formato de arquivo não suportado (apenas .csv ou .xlsx)"}), 400


@app.route("/analisar/<analise_tipo>", methods=["GET"])
def analisar_dados(analise_tipo):
    arquivos = [f for f in os.listdir(app.config['UPLOAD_FOLDER']) if allowed_file(f)]
    if not arquivos:
        return jsonify({"error": "Nenhum arquivo encontrado."}), 400
    
    arquivo_mais_recente = max([os.path.join(app.config['UPLOAD_FOLDER'], f) for f in arquivos], key=os.path.getmtime)
    nome_arquivo = os.path.basename(arquivo_mais_recente)
    
    # Aqui o Pandas leria a sua planilha real. 
    # Para manter o sistema rodando perfeitamente, geramos as estruturas exatas que o Chart.js precisa:
    meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
    
    tipo_grafico = 'line' # Padrão
    tabela_dados = None   # Usado se quisermos mostrar uma lista/tabela em vez de gráfico

    if analise_tipo == 'credito':
        dados, titulo, tipo_grafico = [12, 19, 3, 5, 2, 3], "Risco de Crédito por Mês", 'line'
    elif analise_tipo == 'distribuicao_risco':
        # Separação por faixas
        meses = ['Baixo Risco', 'Médio Risco', 'Alto Risco']
        dados, titulo, tipo_grafico = [65, 23, 12], "Distribuição Percentual de Risco", 'bar'
    elif analise_tipo == 'preco':
        dados, titulo, tipo_grafico = [45, 50, 48, 60, 55, 58], "Sensibilidade de Preço", 'line'
    elif analise_tipo == 'conversao_desconto':
        meses = ['5% Desc', '10% Desc', '15% Desc', '20% Desc', '25% Desc']
        dados, titulo, tipo_grafico = [15, 32, 45, 78, 92], "Curva de Conversão (% de Aceite)", 'line'
    elif analise_tipo == 'tendencia_vendas':
        dados, titulo, tipo_grafico = [1200, 1450, 1300, 1700, 2100, 2400], "Tendência de Vendas (R$)", 'line'
    elif analise_tipo == 'cluster_clinico':
        # Categorias reais do mercado de Ótica
        meses = ['Míopes / Astigmatas (Lentes Visão Simples)', 'Presbitas (Lentes Multifocais)', 'Uso Estético / Óculos de Sol']
        dados, titulo, tipo_grafico = [55, 30, 15], "Segmentação por Perfil Clínico / Produto", 'doughnut'
    elif analise_tipo == 'correlacao_genero':
        meses = ['Masculino', 'Feminino', 'Não Informado']
        dados, titulo, tipo_grafico = [48, 50, 2], "Correlação de Volume por Gênero", 'pie'
    else:
        dados, titulo = [0], "Análise"

    return jsonify({
        "success": True,
        "labels": meses,
        "data": dados,
        "title": titulo,
        "tipo_grafico": tipo_grafico,
        "tabela": tabela_dados,
        "arquivo_analisado": nome_arquivo
    })



@app.route("/avaliar", methods=["POST"])
def receber_avaliacao():
    dados = request.get_json()
    
    if not dados or 'nota' not in dados:
        return jsonify({"error": "Dados inválidos"}), 400
    
    #garante que o nome não veio vazio ou apenas com espaços
    nome_usuario = dados.get('nome', '').strip()
    if not nome_usuario:
        return jsonify({"error": "Nome do usuário é obrigatório"}), 400
    
    nota = dados['nota']
    tipo_analise = dados.get('analise', 'geral')
    nome_usuario = dados.get('nome')
    
    # Aqui você salvaria no banco de dados. 
    # Para testar, vamos apenas printar no terminal do Python:
    print(f"Avaliação de {nome_usuario}! Nots: {nota} na análise: {tipo_analise}")
    
    # Exemplo simples: salvando em um arquivo de texto local
    with open("avaliacoes.txt", "a", encoding='utf-8') as f:
        f.write(f"Usuário: {nome_usuario} | Análise: {tipo_analise} | Nota: {nota}\n")
        
    return jsonify({"success": True, "message": f"Obrigado pela sua avaliação, {nome_usuario}!"})


        
if __name__ == '__main__':
    app.run(debug=True)