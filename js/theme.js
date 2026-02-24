// ============================================
// THEME TOGGLE — Dark/Light Mode
// ============================================

(function () {
    const STORAGE_KEY = 'weathernow-theme';

    function getPreferredTheme() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return saved;
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(STORAGE_KEY, theme);

        // Update toggle icon
        const icon = document.getElementById('theme-icon');
        if (icon) {
            icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        }

        // Notify particles system about theme change
        if (window.onThemeChange) {
            window.onThemeChange(theme);
        }
    }

    // Apply on load (before DOM ready to prevent flash)
    applyTheme(getPreferredTheme());

    // Wait for DOM to add event listener
    document.addEventListener('DOMContentLoaded', function () {
        const toggleBtn = document.getElementById('theme-toggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', function () {
                const current = document.documentElement.getAttribute('data-theme') || 'dark';
                applyTheme(current === 'dark' ? 'light' : 'dark');
            });
        }

        // Re-apply to update icon after DOM is ready
        applyTheme(getPreferredTheme());
    });
})();
