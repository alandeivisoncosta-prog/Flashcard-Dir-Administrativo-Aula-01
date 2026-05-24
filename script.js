// Flashcard Application Logic

let flashcards = [];
let currentIndex = 0;
let isFlipped = false;
let cardStatus = {}; // Track status of each card
let favorites = new Set(); // Track favorite cards

// Load data and initialize
async function init() {
    try {
        const response = await fetch('flashcards.json');
        flashcards = await response.json();
        
        // Initialize card status
        flashcards.forEach(card => {
            cardStatus[card.id] = null; // null, 'easy', 'normal', 'difficult'
        });

        // Load saved data from localStorage
        loadFromLocalStorage();
        
        // Populate category filter
        populateCategoryFilter();
        
        // Display first card
        displayCard();
        updateStats();
    } catch (error) {
        console.error('Erro ao carregar flashcards:', error);
    }
}

// Populate category filter dropdown
function populateCategoryFilter() {
    const categories = [...new Set(flashcards.map(card => card.category))];
    const select = document.getElementById('categoryFilter');
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        select.appendChild(option);
    });

    select.addEventListener('change', (e) => {
        filterByCategory(e.target.value);
    });
}

// Filter cards by category
function filterByCategory(category) {
    if (category === '') {
        // Show all cards
        currentIndex = 0;
        displayCard();
    } else {
        // Filter to category
        const filtered = flashcards.filter(card => card.category === category);
        if (filtered.length > 0) {
            flashcards = filtered;
            currentIndex = 0;
            displayCard();
        }
    }
}

// Display current card
function displayCard() {
    if (flashcards.length === 0) return;

    const card = flashcards[currentIndex];
    const frontText = document.getElementById('frontText');
    const backText = document.getElementById('backText');
    const cardNumber = document.getElementById('cardNumber');
    const categoryBadge = document.getElementById('categoryBadge');
    const flashcardElement = document.getElementById('flashcard');

    frontText.textContent = card.front;
    backText.textContent = card.back;
    cardNumber.textContent = `${currentIndex + 1} / ${flashcards.length}`;
    categoryBadge.textContent = card.category;

    // Reset flip state
    isFlipped = false;
    flashcardElement.classList.remove('flipped');
    document.getElementById('toggleBtn').textContent = 'Ver Resposta';

    // Update progress bar
    updateProgressBar();

    // Update status buttons
    updateStatusButtons();

    // Update navigation buttons
    updateNavButtons();
}

// Update progress bar
function updateProgressBar() {
    const answered = Object.values(cardStatus).filter(status => status !== null).length;
    const progress = (answered / Object.keys(cardStatus).length) * 100;
    
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressText').textContent = `${answered} / ${Object.keys(cardStatus).length}`;
}

// Update status buttons
function updateStatusButtons() {
    const card = flashcards[currentIndex];
    const status = cardStatus[card.id];

    document.getElementById('difficultBtn').classList.remove('active');
    document.getElementById('normalBtn').classList.remove('active');
    document.getElementById('easyBtn').classList.remove('active');

    if (status === 'difficult') {
        document.getElementById('difficultBtn').classList.add('active');
    } else if (status === 'normal') {
        document.getElementById('normalBtn').classList.add('active');
    } else if (status === 'easy') {
        document.getElementById('easyBtn').classList.add('active');
    }
}

// Update navigation buttons
function updateNavButtons() {
    document.getElementById('prevBtn').disabled = currentIndex === 0;
    document.getElementById('nextBtn').disabled = currentIndex === flashcards.length - 1;
}

// Toggle card flip
function toggleFlip() {
    const flashcardElement = document.getElementById('flashcard');
    const toggleBtn = document.getElementById('toggleBtn');

    isFlipped = !isFlipped;
    if (isFlipped) {
        flashcardElement.classList.add('flipped');
        toggleBtn.textContent = 'Ver Pergunta';
    } else {
        flashcardElement.classList.remove('flipped');
        toggleBtn.textContent = 'Ver Resposta';
    }
}

// Set card status
function setCardStatus(status) {
    const card = flashcards[currentIndex];
    cardStatus[card.id] = status;
    updateStatusButtons();
    updateProgressBar();
    updateStats();
    saveToLocalStorage();
}

// Navigate to next card
function nextCard() {
    if (currentIndex < flashcards.length - 1) {
        currentIndex++;
        displayCard();
    }
}

// Navigate to previous card
function prevCard() {
    if (currentIndex > 0) {
        currentIndex--;
        displayCard();
    }
}

// Shuffle cards
function shuffleCards() {
    for (let i = flashcards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flashcards[i], flashcards[j]] = [flashcards[j], flashcards[i]];
    }
    currentIndex = 0;
    displayCard();
}

// Reset progress
function resetProgress() {
    if (confirm('Tem certeza que deseja resetar todo o progresso?')) {
        Object.keys(cardStatus).forEach(key => {
            cardStatus[key] = null;
        });
        updateStats();
        updateProgressBar();
        updateStatusButtons();
        saveToLocalStorage();
    }
}

// Update statistics
function updateStats() {
    const easy = Object.values(cardStatus).filter(s => s === 'easy').length;
    const normal = Object.values(cardStatus).filter(s => s === 'normal').length;
    const difficult = Object.values(cardStatus).filter(s => s === 'difficult').length;
    const unanswered = Object.values(cardStatus).filter(s => s === null).length;

    document.getElementById('easyCount').textContent = easy;
    document.getElementById('normalCount').textContent = normal;
    document.getElementById('difficultCount').textContent = difficult;
    document.getElementById('unansweredCount').textContent = unanswered;
}

// Toggle favorite
function toggleFavorite() {
    const card = flashcards[currentIndex];
    if (favorites.has(card.id)) {
        favorites.delete(card.id);
    } else {
        favorites.add(card.id);
    }
    updateFavoritesList();
    saveToLocalStorage();
}

// Update favorites list
function updateFavoritesList() {
    const favoritesList = document.getElementById('favoritesList');
    favoritesList.innerHTML = '';

    if (favorites.size === 0) {
        favoritesList.innerHTML = '<p style="color: #999; grid-column: 1/-1;">Nenhum favorito ainda. Clique na pergunta para adicionar!</p>';
        return;
    }

    favorites.forEach(cardId => {
        const card = flashcards.find(c => c.id === cardId);
        if (card) {
            const item = document.createElement('div');
            item.className = 'favorite-item';
            item.innerHTML = `
                <div class="favorite-item-question">${card.front}</div>
                <button class="favorite-item-remove" onclick="removeFavorite(${cardId})">✕ Remover</button>
            `;
            item.addEventListener('click', (e) => {
                if (!e.target.classList.contains('favorite-item-remove')) {
                    goToCard(cardId);
                }
            });
            favoritesList.appendChild(item);
        }
    });
}

// Remove favorite
function removeFavorite(cardId) {
    favorites.delete(cardId);
    updateFavoritesList();
    saveToLocalStorage();
}

// Go to specific card
function goToCard(cardId) {
    const index = flashcards.findIndex(c => c.id === cardId);
    if (index !== -1) {
        currentIndex = index;
        displayCard();
    }
}

// Save to localStorage
function saveToLocalStorage() {
    const data = {
        cardStatus: Object.fromEntries(
            Object.entries(cardStatus).map(([key, value]) => [key, value])
        ),
        favorites: Array.from(favorites)
    };
    localStorage.setItem('flashcardsData', JSON.stringify(data));
}

// Load from localStorage
function loadFromLocalStorage() {
    const data = localStorage.getItem('flashcardsData');
    if (data) {
        const parsed = JSON.parse(data);
        cardStatus = parsed.cardStatus || {};
        favorites = new Set(parsed.favorites || []);
    }
}

// Event listeners
document.getElementById('toggleBtn').addEventListener('click', toggleFlip);
document.getElementById('nextBtn').addEventListener('click', nextCard);
document.getElementById('prevBtn').addEventListener('click', prevCard);
document.getElementById('shuffleBtn').addEventListener('click', shuffleCards);
document.getElementById('resetBtn').addEventListener('click', resetProgress);

document.getElementById('difficultBtn').addEventListener('click', () => setCardStatus('difficult'));
document.getElementById('normalBtn').addEventListener('click', () => setCardStatus('normal'));
document.getElementById('easyBtn').addEventListener('click', () => setCardStatus('easy'));

// Click on flashcard to flip
document.getElementById('flashcard').addEventListener('click', toggleFlip);

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') nextCard();
    if (e.key === 'ArrowLeft') prevCard();
    if (e.key === ' ') {
        e.preventDefault();
        toggleFlip();
    }
});

// Initialize on page load
window.addEventListener('DOMContentLoaded', init);
