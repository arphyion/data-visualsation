/**
 * Animations Module
 * Handles Anime.js animations for the dashboard
 */

const Animations = {
    /**
     * Initialize page load animations
     */
    initPageLoad() {
        // Create main timeline
        const timeline = anime.timeline({
            easing: 'easeOutExpo',
            duration: 750
        });

        // Header animation
        timeline.add({
            targets: '.header',
            opacity: [0, 1],
            translateY: [-50, 0],
            duration: 600,
            easing: 'easeOutCubic'
        });

        // Metrics cards staggered animation
        timeline.add({
            targets: '.metric-card',
            opacity: [0, 1],
            translateY: [30, 0],
            delay: anime.stagger(100), // 100ms delay between each card
            duration: 600,
            easing: 'easeOutCubic'
        }, '-=400'); // Start 400ms before header animation ends

        return timeline;
    },

    /**
     * Animate number counter
     * @param {HTMLElement} element - Target element
     * @param {number} targetValue - Target number value
     * @param {number} duration - Animation duration in ms
     * @param {string} prefix - Prefix string (e.g., '$')
     * @param {string} suffix - Suffix string (e.g., '%')
     * @param {number} decimals - Number of decimal places
     */
    animateCounter(element, targetValue, duration = 2000, prefix = '', suffix = '', decimals = 0) {
        const obj = { value: 0 };

        anime({
            targets: obj,
            value: targetValue,
            duration: duration,
            easing: 'easeOutExpo',
            round: decimals === 0 ? 1 : Math.pow(10, decimals),
            update: function () {
                const formattedValue = decimals > 0
                    ? obj.value.toFixed(decimals)
                    : Math.round(obj.value).toLocaleString();
                element.textContent = `${prefix}${formattedValue}${suffix}`;
            }
        });
    },

    /**
     * Animate all metric cards with counter effect
     * @param {Object} metrics - Metrics object with values
     */
    animateMetricCards(metrics) {
        // Wait for cards to appear, then animate counters
        setTimeout(() => {
            // Total Patients
            const totalPatientsEl = document.querySelector('[data-metric="total-patients"] .metric-value');
            if (totalPatientsEl) {
                this.animateCounter(totalPatientsEl, metrics.totalPatients, 2000, '', '', 0);
            }

            // Average Charges
            const avgChargesEl = document.querySelector('[data-metric="avg-charges"] .metric-value');
            if (avgChargesEl) {
                this.animateCounter(avgChargesEl, metrics.avgCharges, 2000, '$', '', 2);
            }

            // Average Age
            const avgAgeEl = document.querySelector('[data-metric="avg-age"] .metric-value');
            if (avgAgeEl) {
                this.animateCounter(avgAgeEl, metrics.avgAge, 2000, '', '', 1);
            }

            // Smoker Percentage
            const smokerPctEl = document.querySelector('[data-metric="smoker-pct"] .metric-value');
            if (smokerPctEl) {
                this.animateCounter(smokerPctEl, metrics.smokerPercentage, 2000, '', '%', 1);
            }

            // Average BMI
            const avgBMIEl = document.querySelector('[data-metric="avg-bmi"] .metric-value');
            if (avgBMIEl) {
                this.animateCounter(avgBMIEl, metrics.avgBMI, 2000, '', '', 1);
            }
        }, 800); // Wait for card entrance animations to complete
    },

    /**
     * Pulse animation for metric cards on hover
     * @param {HTMLElement} element - Target element
     */
    pulseCard(element) {
        anime({
            targets: element,
            scale: [1, 1.02, 1],
            duration: 400,
            easing: 'easeInOutQuad'
        });
    },

    /**
     * Animate chart container entrance
     * @param {string} selector - CSS selector for chart container
     * @param {number} delay - Delay before animation starts
     */
    animateChartEntrance(selector, delay = 0) {
        anime({
            targets: selector,
            opacity: [0, 1],
            scale: [0.9, 1],
            duration: 600,
            delay: delay,
            easing: 'easeOutCubic'
        });
    },

    /**
     * Staggered animation for chart elements
     * @param {string} selector - CSS selector for elements
     * @param {number} staggerDelay - Delay between each element
     */
    staggerElements(selector, staggerDelay = 50) {
        anime({
            targets: selector,
            opacity: [0, 1],
            translateY: [20, 0],
            delay: anime.stagger(staggerDelay),
            duration: 400,
            easing: 'easeOutQuad'
        });
    },

    /**
     * Animate SVG path drawing
     * @param {string} selector - CSS selector for path element
     * @param {number} duration - Animation duration
     */
    drawPath(selector, duration = 1000) {
        const path = document.querySelector(selector);
        if (!path) return;

        const pathLength = path.getTotalLength();

        path.style.strokeDasharray = pathLength;
        path.style.strokeDashoffset = pathLength;

        anime({
            targets: selector,
            strokeDashoffset: [pathLength, 0],
            duration: duration,
            easing: 'easeInOutQuad'
        });
    },

    /**
     * Animate bars growing from bottom
     * @param {string} selector - CSS selector for bar elements
     * @param {number} staggerDelay - Delay between each bar
     */
    growBars(selector, staggerDelay = 50) {
        anime({
            targets: selector,
            scaleY: [0, 1],
            opacity: [0, 1],
            delay: anime.stagger(staggerDelay),
            duration: 600,
            easing: 'easeOutElastic(1, .6)',
            transformOrigin: 'bottom'
        });
    },

    /**
     * Animate circles expanding
     * @param {string} selector - CSS selector for circle elements
     * @param {number} staggerDelay - Delay between each circle
     */
    expandCircles(selector, staggerDelay = 10) {
        anime({
            targets: selector,
            r: [0, function (el) { return el.getAttribute('data-r') || 5; }],
            opacity: [0, 1],
            delay: anime.stagger(staggerDelay),
            duration: 800,
            easing: 'easeOutElastic(1, .8)'
        });
    },

    /**
     * Fade transition for data updates
     * @param {string} selector - CSS selector for elements
     * @param {Function} updateCallback - Function to call during transition
     */
    fadeTransition(selector, updateCallback) {
        const timeline = anime.timeline();

        timeline
            .add({
                targets: selector,
                opacity: [1, 0],
                duration: 300,
                easing: 'easeOutQuad',
                complete: updateCallback
            })
            .add({
                targets: selector,
                opacity: [0, 1],
                duration: 300,
                easing: 'easeInQuad'
            });

        return timeline;
    },

    /**
     * Rotate animation
     * @param {string} selector - CSS selector
     * @param {number} degrees - Rotation degrees
     * @param {number} duration - Animation duration
     */
    rotate(selector, degrees = 360, duration = 1000) {
        anime({
            targets: selector,
            rotate: degrees,
            duration: duration,
            easing: 'easeInOutQuad'
        });
    },

    /**
     * Scale animation
     * @param {string} selector - CSS selector
     * @param {number} scale - Target scale
     * @param {number} duration - Animation duration
     */
    scale(selector, scale = 1.1, duration = 300) {
        anime({
            targets: selector,
            scale: scale,
            duration: duration,
            easing: 'easeOutQuad'
        });
    },

    /**
     * Reset scale animation
     * @param {string} selector - CSS selector
     * @param {number} duration - Animation duration
     */
    resetScale(selector, duration = 300) {
        anime({
            targets: selector,
            scale: 1,
            duration: duration,
            easing: 'easeOutQuad'
        });
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Animations;
}
