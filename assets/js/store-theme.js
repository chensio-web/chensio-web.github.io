    function toggleTheme() {
    document.documentElement.dataset.theme = 
        document.documentElement.dataset.theme === 'dark' 
            ? 'light' 
            : 'dark';
    
    localStorage.setItem('theme', document.documentElement.dataset.theme);
}

// Restaurar tema preferido
document.documentElement.dataset.theme = 
    localStorage.getItem('theme') || 
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
