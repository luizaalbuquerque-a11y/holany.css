// Chaves do localStorage
const STORAGE_TRANSACOES = "cf_transacoes_v1";
const STORAGE_NOME = "cf_nome_usuario_v1";

// Estado inicial carregado do navegador
let transacoes = JSON.parse(localStorage.getItem(STORAGE_TRANSACOES)) || [];
let filtroAtual = "todos";

// Elementos do DOM
const inputNome = document.getElementById("nome");
const tituloUsuario = document.getElementById("titulo-usuario");
const formulario = document.getElementById("formulario");
const tabela = document.getElementById("tabela");
const msgVazia = document.getElementById("msg-vazia");

// Formata números para Real (R$ 0,00)
const formatarMoeda = (valor) => {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

// Salva dados no localStorage
const salvarDados = () => {
    localStorage.setItem(STORAGE_TRANSACOES, JSON.stringify(transacoes));
};

// Carrega o nome salvo ao abrir
const nomeSalvo = localStorage.getItem(STORAGE_NOME) || "";
if (nomeSalvo) {
    inputNome.value = nomeSalvo;
    tituloUsuario.textContent = `Finanças de ${nomeSalvo}`;
}

// Atualiza e salva nome do usuário
inputNome.addEventListener("input", () => {
    const nome = inputNome.value.trim();
    localStorage.setItem(STORAGE_NOME, nome);
    tituloUsuario.textContent = nome ? `Finanças de ${nome}` : "Controle Financeiro";
});

// Envio do formulário (funciona com clique ou Enter)
formulario.addEventListener("submit", (event) => {
    event.preventDefault();

    const tipo = document.getElementById("tipo").value;
    const itemInput = document.getElementById("item");
    const descricaoInput = document.getElementById("descricao");
    const valorInput = document.getElementById("valor");

    const item = itemInput.value.trim();
    const descricao = descricaoInput.value.trim();
    const valor = parseFloat(valorInput.value);

    if (!item || isNaN(valor) || valor <= 0) {
        alert("Preencha o item e um valor maior que zero!");
        return;
    }

    const hoje = new Date().toLocaleDateString("pt-BR");

    transacoes.unshift({
        id: Date.now(),
        data: hoje,
        tipo,
        item,
        descricao: descricao || "-",
        valor
    });

    salvarDados();
    atualizarInterface();

    itemInput.value = "";
    descricaoInput.value = "";
    valorInput.value = "";
    itemInput.focus();
});

// Botões de filtro (Todos, Ganhos, Gastos)
document.querySelectorAll(".btn-filtro").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".btn-filtro").forEach((b) => b.classList.remove("ativo"));
        btn.classList.add("ativo");
        filtroAtual = btn.getAttribute("data-filtro");
        atualizarInterface();
    });
});

// Exportar para CSV (Excel)
document.getElementById("btn-exportar").addEventListener("click", () => {
    if (transacoes.length === 0) {
        alert("Não há dados para exportar.");
        return;
    }

    let csv = "Data;Tipo;Item;Descricao;Valor\n";
    transacoes.forEach((t) => {
        const valorFormatado = (t.tipo === "gasto" ? -t.valor : t.valor).toFixed(2).replace(".", ",");
        csv += `${t.data};${t.tipo.toUpperCase()};"${t.item}";"${t.descricao}";${valorFormatado}\n`;
    });

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "controle-financeiro.csv";
    link.click();
});

// Limpar todos os lançamentos
document.getElementById("btn-limpar").addEventListener("click", () => {
    if (transacoes.length === 0) return;
    if (confirm("Tem certeza que deseja apagar TODOS os lançamentos?")) {
        transacoes = [];
        salvarDados();
        atualizarInterface();
    }
});

// Remover um item específico
function remover(id) {
    transacoes = transacoes.filter((t) => t.id !== id);
    salvarDados();
    atualizarInterface();
}

// Renderiza tabela e calcula totais
function atualizarInterface() {
    tabela.innerHTML = "";

    let totalGanhos = 0;
    let totalGastos = 0;

    // Calcula totais gerais sempre sobre todas as transações
    transacoes.forEach((t) => {
        if (t.tipo === "ganho") {
            totalGanhos += t.valor;
        } else {
            totalGastos += t.valor;
        }
    });

    // Filtra apenas para exibição na tabela
    const listaExibida = transacoes.filter((t) => {
        if (filtroAtual === "todos") return true;
        return t.tipo === filtroAtual;
    });

    msgVazia.style.display = listaExibida.length === 0 ? "block" : "none";

    listaExibida.forEach((t) => {
        const linha = tabela.insertRow();
        const classeCor = t.tipo === "ganho" ? "positivo" : "negativo";
        const sinal = t.tipo === "ganho" ? "+ " : "- ";

        linha.innerHTML = `
            <td class="data-celula">${t.data}</td>
            <td><strong>${t.item}</strong></td>
            <td>${t.descricao}</td>
            <td class="${classeCor}"><strong>${sinal}${formatarMoeda(t.valor)}</strong></td>
            <td>
                <button type="button" class="btn-remover" data-id="${t.id}" title="Remover item">✕</button>
            </td>
        `;
    });

    document.querySelectorAll(".btn-remover").forEach((btn) => {
        btn.addEventListener("click", () => {
            remover(Number(btn.getAttribute("data-id")));
        });
    });

    const saldo = totalGanhos - totalGastos;
    const elSaldo = document.getElementById("saldo");

    document.getElementById("ganhos").textContent = formatarMoeda(totalGanhos);
    document.getElementById("gastos").textContent = formatarMoeda(totalGastos);
    elSaldo.textContent = formatarMoeda(saldo);

    elSaldo.className = saldo >= 0 ? "positivo" : "negativo";
}

// Inicializa a tela ao carregar
atualizarInterface();
