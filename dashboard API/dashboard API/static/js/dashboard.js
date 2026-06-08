let meuGrafico = null;
let analiseAtual = 'credito';

document.addEventListener("DOMContentLoaded", function () {
    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("fileInput");
    const navButtons = document.querySelectorAll(".nav-btn");

    // --- LOGICA DE ALTERNÂNCIA DE ABAS ---
    navButtons.forEach(button => {
        button.addEventListener("click", function () {
            navButtons.forEach(btn => btn.classList.remove("active"));
            //this.classList.remove("active");
            this.classList.add("active");

            analiseAtual = this.getAttribute("data-target");
            document.getElementById("painel-titulo").innerText = `Painel Analítico: ${this.innerText}`;
            
            // Solicita a nova análise ao backend
            buscarAnalise(analiseAtual);
        });
    });

    // --- LOGICA DA DROPZONE (DRAG & DROP) ---
    dropzone.addEventListener("click", () => fileInput.click());

    dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
    });

    dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("dragover");
    });

    dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files.length > 0) {
            enviarArquivo(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            enviarArquivo(e.target.files[0]);
        }
    });




//-------------------------------------------------------------------------------------------------------------



// Procure pelo trecho onde você adicionou o evento das estrelas e atualize para isto:
const botoesEstrelas = document.querySelectorAll(".btn-estrela");

botoesEstrelas.forEach(botao => {
    botao.addEventListener("click", function () {

        const campoNome = document.getElementById("nome-usuario");

        if (!campoNome){
            console.error("Erro: O elemento input 'nome_usuario' não foi encontrado no HTML");
        }

        //1. Captura o valor digitado e remove espaços em branco extras
        const nomeDigitado = document.getElementById("nome-usuario").value.trim();

        //2. Nova validação: se o campo estiver vazio, barra o envio
        if (nomeDigitado === "") {
            alert("Por favor, digite seu nome antes de avaliar.");
            document.getElementById("nome-usuario").focus();//coloca o cursor no campo
            return; // Impede o envio se o nome estiver vazio
        }

        const notaSelecionada = this.getAttribute("data-nota");
        
        // Envia a nota e o nome para o Flask
        fetch("/avaliar", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                nota: notaSelecionada,
                analise: analiseAtual,
                nome: nomeDigitado // Enviando o nome preenchido
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Esconde as estrelas e o campo de nome, depois mostra o sucesso
                document.querySelector(".estrelas").style.display = "none";
                document.getElementById("nome-usuario").parentElement.style.display = "none";
                
                const msg = document.getElementById("mensagem-feedback");
                msg.innerText = data.message;
                msg.style.display = "block";
            }
        })
        .catch(error => console.error("Erro ao enviar avaliação:", error));
    });
});


});

// Envia o arquivo via AJAX (Fetch API) para o Flask
function enviarArquivo(file) {
    const formData = new FormData();
    formData.append("file", file);

    document.getElementById("status-arquivo").innerText = "Enviando...";

    fetch("/upload", {
        method: "POST",
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById("status-arquivo").innerText = "Sucesso!";
            document.getElementById("nome-arquivo").innerText = file.name;
            // Após upload de sucesso, executa a análise da aba selecionada
            buscarAnalise(analiseAtual);
        } else {
            document.getElementById("status-arquivo").innerText = "Erro no envio";
            alert(data.error);
        }
    })
    .catch(error => {
        console.error("Erro:", error);
        document.getElementById("status-arquivo").innerText = "Erro de conexão";
    });
}

// Busca os dados processados e reconstrói o gráfico
function buscarAnalise(tipo) {
    fetch(`/analisar/${tipo}`)
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            document.getElementById("status-arquivo").innerText = "Aguardando arquivo...";
            return;
        }

        document.getElementById("status-arquivo").innerText = "Análise concluída!";
        document.getElementById("nome-arquivo").innerText = data.arquivo_analisado;
        renderizarGrafico(data.labels, data.data, data.title, data.tipo_grafico);
    })
    .catch(error => {
        console.error("Erro ao buscar análise:", error);
        document.getElementById("status-arquivo").innerText = "Erro ao processar dados";
    });
}

function renderizarGrafico(labels, dados, titulo, tipoGrafico) {
    const ctx = document.getElementById('grafico').getContext('2d');
    if (meuGrafico) { meuGrafico.destroy(); }

    // Define cores variadas automáticas se o gráfico for de pizza/donut
    const coresEstaticas = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

    meuGrafico = new Chart(ctx, {
        type: tipoGrafico,
        data: {
            labels: labels,
            datasets: [{
                label: titulo,
                data: dados,
                backgroundColor: tipoGrafico === 'line' ? 'rgba(37, 99, 235, 0.2)' : coresEstaticas,
                borderColor: tipoGrafico === 'line' ? '#2563eb' : 'transparent',
                borderWidth: 2,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: 'white' } } }
        }
    });
}
