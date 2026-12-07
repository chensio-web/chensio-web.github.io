// footer-loader.js
async function loadFooter() {
    try {
        // Cargar el contenido del footer
        const response = await fetch('/store/footer-en.html');
        const footerContenten = await response.text();
        
        // Insertar el contenido del footer
        document.getElementById('footer-container-en').innerHTML = footerContenten;
        
        // Cargar los scripts necesarios después de insertar el footer
        loadFooterScripts();
    } catch (error) {
        console.error('Error al cargar el footer:', error);
    }
}

function loadFooterScripts() {
    // Cargar el script de Brevo Forms
    const brevoScript = document.createElement('script');
    brevoScript.src = 'https://sibforms.com/forms/end-form/build/main.js';
    brevoScript.defer = true;
    document.body.appendChild(brevoScript);

    // Configurar las variables necesarias para Brevo
    window.REQUIRED_CODE_ERROR_MESSAGE = 'Elija un código de país';
    window.LOCALE = 'es';
    window.EMAIL_INVALID_MESSAGE = window.SMS_INVALID_MESSAGE = 
        "La información que ha proporcionado no es válida. Compruebe el formato del campo e inténtelo de nuevo.";
    window.REQUIRED_ERROR_MESSAGE = "Este campo no puede quedarse vacío. ";
    window.GENERIC_INVALID_MESSAGE = 
        "La información que ha proporcionado no es válida. Compruebe el formato del campo e inténtelo de nuevo.";
    window.translation = {
        common: {
            selectedList: '{quantity} lista seleccionada',
            selectedLists: '{quantity} listas seleccionadas'
        }
    };
    window.AUTOHIDE = Boolean(0);

    // Cargar script personalizado de noticias si existe
    const newsScript = document.createElement('script');
    newsScript.src = 'https://chensio.com/js/store-news.js';
    document.body.appendChild(newsScript);
}

// Cargar el footer cuando el documento esté listo
document.addEventListener('DOMContentLoaded', loadFooter);