// ============================================
// WEATHER-AWARE PARTICLE SYSTEM
// ============================================

(function () {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let particles = [];
    let currentMode = 'default';
    let currentTheme = 'dark';
    let animationId = null;
    const isMobile = window.innerWidth < 768;
    const mobileFactor = isMobile ? 0.5 : 1; // Halve particles on mobile

    // Particle configs per weather mode
    const MODES = {
        default: {
            count: 55,
            create: () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2 + 0.5,
                speedX: (Math.random() - 0.5) * 0.3,
                speedY: (Math.random() - 0.5) * 0.15,
                opacity: Math.random() * 0.25 + 0.05,
                hue: Math.random() > 0.7 ? 35 : 210,
            }),
            draw: drawDot,
            connect: true,
            connectColor: () => currentTheme === 'light'
                ? 'rgba(180, 120, 30, 0.06)'
                : 'rgba(240, 168, 48, 0.03)',
        },
        clear: {
            count: 40,
            create: () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 3 + 1,
                speedX: (Math.random() - 0.5) * 0.2,
                speedY: -Math.random() * 0.15 - 0.05,
                opacity: Math.random() * 0.3 + 0.08,
                hue: 40 + Math.random() * 15,
            }),
            draw: drawSunParticle,
            connect: false,
        },
        rain: {
            count: 100,
            create: () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 1.5 + 0.5,
                length: Math.random() * 18 + 8,
                speedX: -0.3 - Math.random() * 0.2,
                speedY: 4 + Math.random() * 6,
                opacity: Math.random() * 0.25 + 0.1,
            }),
            draw: drawRainDrop,
            connect: false,
        },
        snow: {
            count: 60,
            create: () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 3 + 1,
                speedX: (Math.random() - 0.5) * 0.6,
                speedY: 0.3 + Math.random() * 0.7,
                opacity: Math.random() * 0.5 + 0.2,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: 0.01 + Math.random() * 0.02,
            }),
            draw: drawSnowFlake,
            connect: false,
        },
        clouds: {
            count: 20,
            create: () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 40 + 20,
                speedX: 0.1 + Math.random() * 0.2,
                speedY: (Math.random() - 0.5) * 0.05,
                opacity: Math.random() * 0.06 + 0.02,
            }),
            draw: drawCloud,
            connect: false,
        },
        fog: {
            count: 15,
            create: () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 80 + 40,
                speedX: 0.05 + Math.random() * 0.1,
                speedY: (Math.random() - 0.5) * 0.02,
                opacity: Math.random() * 0.04 + 0.01,
            }),
            draw: drawFog,
            connect: false,
        },
    };

    // Draw functions
    function drawDot(p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 70%, ${currentTheme === 'light' ? '40%' : '65%'}, ${p.opacity})`;
        ctx.fill();
    }

    function drawSunParticle(p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        const lightness = currentTheme === 'light' ? '55%' : '65%';
        ctx.fillStyle = `hsla(${p.hue}, 80%, ${lightness}, ${p.opacity})`;
        ctx.fill();

        // Glow
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 80%, ${lightness}, ${p.opacity * 0.15})`;
        ctx.fill();
    }

    function drawRainDrop(p) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.speedX * 2, p.y + p.length);
        const alpha = currentTheme === 'light' ? p.opacity * 1.5 : p.opacity;
        ctx.strokeStyle = `rgba(100, 180, 255, ${alpha})`;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    function drawSnowFlake(p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        const color = currentTheme === 'light' ? '70%' : '95%';
        ctx.fillStyle = `hsla(210, 30%, ${color}, ${p.opacity})`;
        ctx.fill();
    }

    function drawCloud(p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        const color = currentTheme === 'light'
            ? `rgba(150, 160, 170, ${p.opacity})`
            : `rgba(200, 210, 220, ${p.opacity})`;
        ctx.fillStyle = color;
        ctx.fill();
    }

    function drawFog(p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        const color = currentTheme === 'light'
            ? `rgba(160, 170, 180, ${p.opacity})`
            : `rgba(180, 190, 200, ${p.opacity})`;
        ctx.fillStyle = color;
        ctx.fill();
    }

    // Resize handler
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    // Initialize particles for current mode
    function initParticles() {
        const mode = MODES[currentMode] || MODES.default;
        particles = [];
        const count = Math.floor(mode.count * mobileFactor);
        for (let i = 0; i < count; i++) {
            particles.push(mode.create());
        }
    }

    // Animation loop
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const mode = MODES[currentMode] || MODES.default;

        particles.forEach(p => {
            // Update position
            p.x += p.speedX;
            p.y += p.speedY;

            // Wobble for snow
            if (p.wobble !== undefined) {
                p.wobble += p.wobbleSpeed;
                p.x += Math.sin(p.wobble) * 0.3;
            }

            // Wrap around
            if (p.x < -50) p.x = canvas.width + 50;
            if (p.x > canvas.width + 50) p.x = -50;
            if (p.y < -50) p.y = canvas.height + 50;
            if (p.y > canvas.height + 50) p.y = -50;

            // Draw
            mode.draw(p);
        });

        // Draw connections (default mode only)
        if (mode.connect) {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 120) {
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        const baseColor = mode.connectColor ? mode.connectColor() : 'rgba(240, 168, 48, 0.03)';
                        ctx.strokeStyle = baseColor;
                        ctx.globalAlpha = 1 - dist / 120;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                        ctx.globalAlpha = 1;
                    }
                }
            }
        }

        animationId = requestAnimationFrame(animate);
    }

    // Map weather description to particle mode
    function descriptionToMode(desc) {
        if (!desc) return 'default';
        const d = desc.toLowerCase();
        if (d.includes('rain') || d.includes('drizzle') || d.includes('shower')) return 'rain';
        if (d.includes('snow') || d.includes('sleet') || d.includes('blizzard')) return 'snow';
        if (d.includes('fog') || d.includes('mist') || d.includes('haze') || d.includes('smoke')) return 'fog';
        if (d.includes('clear')) return 'clear';
        if (d.includes('cloud') || d.includes('overcast')) return 'clouds';
        return 'default';
    }

    // Public API: update particles based on weather
    window.updateWeatherParticles = function (description) {
        const newMode = descriptionToMode(description);
        if (newMode !== currentMode) {
            currentMode = newMode;
            initParticles();

            // Also update body class for background gradient shifts
            document.body.className = document.body.className.replace(/weather-\S+/g, '').trim();
            document.body.classList.add('weather-' + newMode);
        }
    };

    // Public API: theme changed
    window.onThemeChange = function (theme) {
        currentTheme = theme;
    };

    // Debounced resize
    let resizeTimer;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
    });

    // Pause when tab is hidden for battery savings
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            if (animationId) cancelAnimationFrame(animationId);
        } else {
            animate();
        }
    });

    resize();
    initParticles();
    animate();
})();
