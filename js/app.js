// Importações Firebase 12.x
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// Configuração Firebase
const firebaseConfig = {
    apiKey: "AIzaSyAxeMhl09f-ZOMXo2O429ka1RCHuvOxLNw",
    authDomain: "projdesenvolvimentoecomm-fed91.firebaseapp.com",
    projectId: "projdesenvolvimentoecomm-fed91",
    storageBucket: "projdesenvolvimentoecomm-fed91.firebasestorage.app",
    messagingSenderId: "342114087583",
    appId: "1:342114087583:web:dc9ea80e2cb2297eb1e8aa"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Estado da Aplicação
let cart = [];
let usdToBrlRate = 5.20;
let ttsActive = false;
let currentLang = "pt"; // Idioma padrão

document.addEventListener("DOMContentLoaded", () => {
    fetchExchangeRate();
    initCartButtons();
    initSlider();
    initExitIntent();
    initTTS();
    initThemeToggle();
    initChatbot();
    initLanguageToggle(); // Inicializa evento do idioma
});

/* ==========================================================================
   1. GERENCIAMENTO DE IDIOMAS (PT / EN)
   ========================================================================== */
function initLanguageToggle() {
    const langSelect = document.getElementById("lang-toggle");
    
    langSelect.addEventListener("change", (e) => {
        currentLang = e.target.value;
        switchLanguage(currentLang);
    });
}

function switchLanguage(lang) {
    // 1. Atualiza elementos gerais com data-pt e data-en
    const translatableElements = document.querySelectorAll("[data-pt][data-en]");
    translatableElements.forEach(el => {
        const text = el.getAttribute(`data-${lang}`);
        if (text) {
            el.innerText = text;
        }
    });

    // 2. Atualiza placeholders dos inputs
    const nameInput = document.getElementById("client-name");
    const chatInput = document.getElementById("chat-input");
    
    if (nameInput) nameInput.placeholder = lang === "pt" ? "Digite seu nome" : "Enter your name";
    if (chatInput) chatInput.placeholder = lang === "pt" ? "Digite sua mensagem..." : "Type a message...";

    // 3. Re-renderiza o carrinho para atualizar os nomes dos produtos em tela
    updateCart();
}

/* ==========================================================================
   2. CONSUMO DA API DE CÂMBIO
   ========================================================================== */
async function fetchExchangeRate() {
    try {
        const res = await fetch("https://open.er-api.com/v6/latest/USD");
        const data = await res.json();
        if (data && data.rates && data.rates.BRL) {
            usdToBrlRate = data.rates.BRL;
            document.getElementById("exchange-rate").innerText = usdToBrlRate.toFixed(2);
        }
    } catch (error) {
        console.error("Erro na cotação:", error);
    }
}

/* ==========================================================================
   3. GERENCIAMENTO DO CARRINHO DE COMPRAS
   ========================================================================== */
function initCartButtons() {
    const buttons = document.querySelectorAll(".add-to-cart-btn");
    buttons.forEach(btn => {
        btn.addEventListener("click", () => {
            const product = {
                id: btn.getAttribute("data-id"),
                namePt: btn.getAttribute("data-name-pt"),
                nameEn: btn.getAttribute("data-name-en"),
                priceUSD: parseFloat(btn.getAttribute("data-price")),
                img: btn.getAttribute("data-img")
            };
            cart.push(product);
            updateCart();
        });
    });
}

function updateCart() {
    document.getElementById("cart-count").innerText = cart.length;
    const cartItemsDiv = document.getElementById("cart-items");
    
    cartItemsDiv.innerHTML = cart.map(item => {
        const name = currentLang === "pt" ? item.namePt : item.nameEn;
        return `
            <div style="display:flex; justify-content:space-between; margin-bottom: 0.5rem; align-items:center;">
                <span>${name}</span>
                <span>$${item.priceUSD.toFixed(2)}</span>
            </div>
        `;
    }).join('');

    const totalUSD = cart.reduce((sum, item) => sum + item.priceUSD, 0);
    const totalBRL = totalUSD * usdToBrlRate;

    document.getElementById("total-usd").innerText = `$${totalUSD.toFixed(2)}`;
    document.getElementById("total-brl").innerText = `R$ ${totalBRL.toFixed(2)}`;
}

// Controle dos Modais de Carrinho e Checkout
document.getElementById("cart-btn").onclick = () => document.getElementById("cart-modal").style.display = "flex";
document.getElementById("close-cart").onclick = () => document.getElementById("cart-modal").style.display = "none";
document.getElementById("checkout-btn").onclick = () => {
    document.getElementById("cart-modal").style.display = "none";
    document.getElementById("checkout-modal").style.display = "flex";
};
document.getElementById("close-checkout").onclick = () => document.getElementById("checkout-modal").style.display = "none";

/* ==========================================================================
   4. CHECKOUT E FIREBASE
   ========================================================================== */
document.getElementById("checkout-form").onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById("client-name").value;
    const email = document.getElementById("client-email").value;
    const totalUSD = cart.reduce((sum, item) => sum + item.priceUSD, 0);

    const orderData = {
        clientName: name,
        clientEmail: email,
        items: cart,
        totalUSD: totalUSD,
        totalBRL: (totalUSD * usdToBrlRate).toFixed(2),
        timestamp: new Date()
    };

    try {
        await addDoc(collection(db, "orders"), orderData);
        
        emailjs.send("SUA_SERVICE_ID", "SUA_TEMPLATE_ID", {
            to_name: name,
            to_email: email,
            total_brl: orderData.totalBRL
        });

        const successMsg = currentLang === "pt" ? "Pedido concluído com sucesso!" : "Order completed successfully!";
        alert(successMsg);
        cart = [];
        updateCart();
        document.getElementById("checkout-modal").style.display = "none";
    } catch (err) {
        console.error("Erro ao salvar:", err);
    }
};

/* ==========================================================================
   5. ACESSIBILIDADE DE VOZ E TEMAS
   ========================================================================== */
function initThemeToggle() {
    const btn = document.getElementById("theme-toggle");
    btn.onclick = () => {
        const currentTheme = document.documentElement.getAttribute("data-theme");
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", newTheme);
        btn.querySelector("i").className = newTheme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
    };
}

function initTTS() {
    const ttsBtn = document.getElementById("tts-toggle");
    const voiceSelect = document.getElementById("tts-voice");

    ttsBtn.onclick = () => {
        ttsActive = !ttsActive;
        ttsBtn.style.color = ttsActive ? "var(--accent-color)" : "var(--text-color)";
    };

    document.body.addEventListener("mouseover", (e) => {
        if (!ttsActive) return;
        const text = e.target.innerText;
        if (text && text.length < 150) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            
            // Define o idioma da voz conforme a seleção do usuário
            utterance.lang = currentLang === "pt" ? "pt-BR" : "en-US";
            
            const voices = window.speechSynthesis.getVoices();
            const isFemale = voiceSelect.value === "female";
            
            // Busca a voz adequada para o idioma escolhido
            const selectedVoice = voices.find(v => 
                v.lang.includes(currentLang) && 
                (isFemale ? (v.name.includes("Luciana") || v.name.includes("Zira") || v.name.includes("Google")) 
                          : (v.name.includes("Daniel") || v.name.includes("David")))
            );
            
            if (selectedVoice) utterance.voice = selectedVoice;
            window.speechSynthesis.speak(utterance);
        }
    });
}

/* ==========================================================================
   6. CARROSSEL, EXIT INTENT E CHATBOT
   ========================================================================== */
function initSlider() {
    const slides = document.querySelectorAll(".slide");
    let index = 0;
    if(slides.length === 0) return;

    setInterval(() => {
        slides[index].classList.remove("active");
        index = (index + 1) % slides.length;
        slides[index].classList.add("active");
    }, 4000);
}

function initExitIntent() {
    let triggered = false;
    document.addEventListener("mouseleave", (e) => {
        if (e.clientY < 0 && !triggered) {
            triggered = true;
            document.getElementById("exit-modal").style.display = "flex";
        }
    });
    document.getElementById("close-exit").onclick = () => {
        document.getElementById("exit-modal").style.display = "none";
    };
}

function initChatbot() {
    const toggleBtn = document.getElementById("chatbot-toggle");
    const box = document.getElementById("chatbot-box");
    const closeBtn = document.getElementById("close-chat");
    const sendBtn = document.getElementById("send-chat");
    const input = document.getElementById("chat-input");
    const messages = document.getElementById("chat-messages");

    toggleBtn.onclick = () => box.classList.toggle("hidden");
    closeBtn.onclick = () => box.classList.add("hidden");

    sendBtn.onclick = () => {
        const text = input.value.trim();
        if (text) {
            const userLabel = currentLang === "pt" ? "Você" : "You";
            messages.innerHTML += `<p><strong>${userLabel}:</strong> ${text}</p>`;
            input.value = "";
            setTimeout(() => {
                const botReply = currentLang === "pt" ? "Obrigado por sua mensagem!" : "Thank you for your message!";
                messages.innerHTML += `<p class="bot-msg"><strong>Bot:</strong> ${botReply}</p>`;
                messages.scrollTop = messages.scrollHeight;
            }, 1000);
        }
    };
}