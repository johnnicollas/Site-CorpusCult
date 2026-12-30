document.addEventListener('DOMContentLoaded', () => {
    iniciarMenu();
    iniciarPalco();
    iniciarFormulario();
});

/* ---------- Menu do celular ---------- */

function iniciarMenu() {
    const botao = document.querySelector('#menu-toggle');
    const menu = document.querySelector('#menu');
    if (!botao || !menu) return;

    const abrir = (aberto) => {
        menu.classList.toggle('aberto', aberto);
        botao.setAttribute('aria-expanded', aberto);
        botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    };
    const estaAberto = () => menu.classList.contains('aberto');

    botao.addEventListener('click', () => abrir(!estaAberto()));
    menu.addEventListener('click', (evento) => {
        if (evento.target.closest('a')) abrir(false);
    });
    document.addEventListener('click', (evento) => {
        if (estaAberto() && !evento.target.closest('.topo')) abrir(false);
    });
    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && estaAberto()) {
            abrir(false);
            botao.focus();
        }
    });
}

/* ---------- Artistas: a foto escolhida vira o fundo da seção ---------- */

function iniciarPalco() {
    const palco = document.querySelector('.palco');
    if (!palco) return;

    const botoes = [...palco.querySelectorAll('[data-artista]')];

    const mostrar = (id) => {
        botoes.forEach((botao) => {
            const ativo = botao.dataset.artista === id;
            botao.setAttribute('aria-pressed', ativo);
            document.querySelector(`#artista-${botao.dataset.artista}`).classList.toggle('ativo', ativo);
        });
    };

    botoes.forEach((botao) => {
        botao.addEventListener('click', () => mostrar(botao.dataset.artista));
    });

    // No celular, arrastar para o lado troca de artista
    let inicio = null;
    palco.addEventListener('touchstart', (evento) => {
        const toque = evento.changedTouches[0];
        inicio = { x: toque.clientX, y: toque.clientY };
    }, { passive: true });
    palco.addEventListener('touchend', (evento) => {
        if (!inicio) return;
        const toque = evento.changedTouches[0];
        const dx = toque.clientX - inicio.x;
        const dy = toque.clientY - inicio.y;
        inicio = null;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 2) return;

        const atual = botoes.findIndex((botao) => botao.getAttribute('aria-pressed') === 'true');
        const proximo = (atual + (dx < 0 ? 1 : -1) + botoes.length) % botoes.length;
        mostrar(botoes[proximo].dataset.artista);
    }, { passive: true });

    // Links como index.html#artista-erik (página Sobre) abrem no artista certo
    const abrirPeloEndereco = () => {
        const id = location.hash.replace('#artista-', '');
        if (location.hash.startsWith('#artista-') && botoes.some((b) => b.dataset.artista === id)) {
            mostrar(id);
            palco.scrollIntoView();
        }
    };
    abrirPeloEndereco();
    window.addEventListener('hashchange', abrirPeloEndereco);
}

/* ---------- Pedido de orçamento pelo WhatsApp ---------- */

function iniciarFormulario() {
    const formulario = document.querySelector('#contact-form');
    if (!formulario) return;

    const WHATSAPP = '5583988075802';
    const campos = formulario.elements;
    const aviso = document.querySelector('#form-message');
    formulario.noValidate = true; // as mensagens de erro são as nossas, ao lado de cada campo

    // contato.html?artista=erik já chega com o artista escolhido
    const pedido = new URLSearchParams(location.search).get('artista');
    const opcao = [...campos.artista.options].find((o) => pedido && o.dataset.artista === pedido);
    if (opcao) opcao.selected = true;

    const regras = {
        nome: (valor) => valor.length < 3 && 'Escreva seu nome com pelo menos 3 letras.',
        tamanho: () => !campos.tamanho.validity.valid && 'Use um número inteiro de 1 a 200.',
        artista: (valor) => valor === '' && 'Escolha um artista ou marque “Ainda não sei”.',
        mensagem: (valor) => valor === '' && 'Descreva sua ideia para o estúdio calcular o orçamento.',
    };

    const validar = (nome) => {
        const campo = campos[nome];
        const erro = regras[nome](campo.value.trim());
        const idErro = `${nome}-erro`;
        document.getElementById(idErro)?.remove();

        if (erro) {
            const texto = document.createElement('p');
            texto.id = idErro;
            texto.className = 'campo__erro';
            texto.textContent = erro;
            campo.after(texto);
            campo.setAttribute('aria-invalid', 'true');
            campo.setAttribute('aria-describedby', idErro);
        } else {
            campo.removeAttribute('aria-invalid');
            campo.removeAttribute('aria-describedby');
        }
        return !erro;
    };

    // Depois do primeiro erro, o campo se corrige enquanto a pessoa digita
    Object.keys(regras).forEach((nome) => {
        campos[nome].addEventListener('input', () => {
            if (campos[nome].hasAttribute('aria-invalid')) validar(nome);
        });
    });

    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        aviso.replaceChildren();

        const invalidos = Object.keys(regras).filter((nome) => !validar(nome));
        if (invalidos.length) {
            campos[invalidos[0]].focus();
            return;
        }

        const valor = (nome) => campos[nome].value.trim();
        const texto = [
            `Olá, meu nome é ${valor('nome')}.`,
            valor('telefone') && `Telefone: ${valor('telefone')}`,
            `Artista: ${valor('artista')}`,
            valor('tamanho') && `Tamanho: ${valor('tamanho')} cm`,
            `Ideia: ${valor('mensagem')}`,
        ].filter(Boolean).join('\n');

        const endereco = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
        window.open(endereco, '_blank', 'noopener');

        // O texto continua no formulário: se o navegador bloquear a aba, nada se perde
        const link = document.createElement('a');
        link.href = endereco;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Abrir a conversa';
        aviso.append('Seu pedido está pronto no WhatsApp. Se a aba não abriu: ', link);
    });
}
