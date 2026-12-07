document.addEventListener('DOMContentLoaded', function() {
    // Comprobamos si es dispositivo móvil
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    
    if (!isMobile) {  // Solo ejecutamos en desktop
        const images = document.querySelectorAll('img[data-hover]'); // Selecciona cualquier img que tenga data-hover
        
        images.forEach(img => {
            const hoverImage = new Image();
            hoverImage.src = img.dataset.hover; // Precarga la imagen
            
            const originalSrc = img.src; // Guardamos la imagen original
            
            img.addEventListener('mouseenter', function() {
                this.src = this.dataset.hover;
            });
            
            img.addEventListener('mouseleave', function() {
                this.src = originalSrc;
            });
        });
    }
});