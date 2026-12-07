const emailInput = document.getElementById('EMAIL');
const submitBtn = document.getElementById('submitBtn');
const honeypot = document.querySelector('.honeypot');
const form = document.getElementById('sib-form');
const successMessage = document.getElementById('success-message');

// Aseguramos que el botón comience con la clase 'hidden'
submitBtn.classList.add('hidden');
let lastTyped = Date.now();

// Función para validar email con regex
function isValidEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
}

emailInput.addEventListener('input', () => {
    const now = Date.now();
    const timeDiff = now - lastTyped;
    if (timeDiff < 100) {
        return;
    }
    lastTyped = now;
    
    const isValid = isValidEmail(emailInput.value);
    submitBtn.disabled = !isValid;
    if (isValid) {
        submitBtn.classList.remove('hidden');
    } else {
        submitBtn.classList.add('hidden');
    }
});

// Observar cambios en el mensaje de éxito
const successObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
        if (mutation.target.classList.contains('sib-form-message-panel--active')) {
            // Cuando el mensaje de éxito está activo, ocultar el formulario
            form.style.display = 'none';
            // O si prefieres usar clases:
            // form.classList.add('hidden');
            
            // Opcional: restablecer el formulario después de un tiempo
            setTimeout(() => {
                emailInput.value = '';
                submitBtn.classList.add('hidden');
                successMessage.classList.remove('sib-form-message-panel--active');
                // form.style.display = ''; // Si quieres que el formulario vuelva a aparecer
            }, 3000);
        }
    });
});

// Iniciar la observación del mensaje de éxito
if (successMessage) {
    successObserver.observe(successMessage, {
        attributes: true,
        attributeFilter: ['class']
    });
}

function handleSubmit(e) {
    e.preventDefault();
    if (honeypot.value) {
        console.log('Bot detected');
        return;
    }
    console.log('Email submitted:', emailInput.value);
}