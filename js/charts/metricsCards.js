/**
 * Metrics Cards Module
 * Handles rendering and interaction for key metrics cards
 */

const MetricsCards = {
    /**
     * Initialize metrics cards
     * @param {Object} metrics - Calculated metrics object
     */
    init(metrics) {
        console.log('Initializing metrics cards with data:', metrics);

        // Update data-target attributes for animation
        this.updateTargetValues(metrics);

        // Add hover interactions
        this.addHoverEffects();

        // Add click interactions
        this.addClickEffects();
    },

    /**
     * Update target values for counter animations
     * @param {Object} metrics - Metrics object
     */
    updateTargetValues(metrics) {
        const cards = {
            'total-patients': metrics.totalPatients,
            'avg-charges': metrics.avgCharges,
            'avg-age': metrics.avgAge,
            'smoker-pct': metrics.smokerPercentage,
            'avg-bmi': metrics.avgBMI
        };

        Object.entries(cards).forEach(([metric, value]) => {
            const card = document.querySelector(`[data-metric="${metric}"]`);
            if (card) {
                const valueElement = card.querySelector('.metric-value');
                if (valueElement) {
                    valueElement.setAttribute('data-target', value);
                }
            }
        });
    },

    /**
     * Add hover effects to metric cards
     */
    addHoverEffects() {
        const cards = document.querySelectorAll('.metric-card');

        cards.forEach(card => {
            card.addEventListener('mouseenter', (e) => {
                this.onCardHover(e.currentTarget);
            });

            card.addEventListener('mouseleave', (e) => {
                this.onCardLeave(e.currentTarget);
            });
        });
    },

    /**
     * Add click effects to metric cards
     */
    addClickEffects() {
        const cards = document.querySelectorAll('.metric-card');

        cards.forEach(card => {
            card.addEventListener('click', (e) => {
                this.onCardClick(e.currentTarget);
            });
        });
    },

    /**
     * Handle card hover
     * @param {HTMLElement} card - Card element
     */
    onCardHover(card) {
        // Pulse animation on hover
        if (typeof Animations !== 'undefined') {
            Animations.pulseCard(card);
        }

        // Add aria-label for accessibility
        const metric = card.getAttribute('data-metric');
        const valueElement = card.querySelector('.metric-value');
        const labelElement = card.querySelector('.metric-label');

        if (valueElement && labelElement) {
            const value = valueElement.textContent;
            const label = labelElement.textContent;
            card.setAttribute('aria-label', `${label}: ${value}`);
        }
    },

    /**
     * Handle card leave
     * @param {HTMLElement} card - Card element
     */
    onCardLeave(card) {
        // Reset any temporary states
        card.removeAttribute('aria-label');
    },

    /**
     * Handle card click
     * @param {HTMLElement} card - Card element
     */
    onCardClick(card) {
        const metric = card.getAttribute('data-metric');
        console.log(`Metric card clicked: ${metric}`);

        // Add a brief scale animation
        anime({
            targets: card,
            scale: [1, 0.95, 1],
            duration: 300,
            easing: 'easeInOutQuad'
        });

        // Emit custom event for other components to listen to
        const event = new CustomEvent('metricCardClick', {
            detail: { metric }
        });
        document.dispatchEvent(event);
    },

    /**
     * Update metrics with new data
     * @param {Object} newMetrics - New metrics object
     */
    update(newMetrics) {
        console.log('Updating metrics cards with new data:', newMetrics);

        // Fade out current values
        const valueElements = document.querySelectorAll('.metric-value');

        anime({
            targets: valueElements,
            opacity: [1, 0],
            duration: 300,
            easing: 'easeOutQuad',
            complete: () => {
                // Update values
                this.updateTargetValues(newMetrics);

                // Animate new values
                if (typeof Animations !== 'undefined') {
                    Animations.animateMetricCards(newMetrics);
                }

                // Fade in new values
                anime({
                    targets: valueElements,
                    opacity: [0, 1],
                    duration: 300,
                    easing: 'easeInQuad'
                });
            }
        });
    },

    /**
     * Highlight a specific metric card
     * @param {string} metric - Metric identifier
     */
    highlight(metric) {
        const card = document.querySelector(`[data-metric="${metric}"]`);
        if (!card) return;

        // Add highlight animation
        anime({
            targets: card,
            scale: [1, 1.05, 1],
            duration: 600,
            easing: 'easeInOutQuad'
        });

        // Add temporary glow effect
        card.style.boxShadow = '0 0 40px rgba(103, 126, 234, 0.6)';

        setTimeout(() => {
            card.style.boxShadow = '';
        }, 1000);
    },

    /**
     * Get current metric values
     * @returns {Object} Current metrics
     */
    getCurrentMetrics() {
        const metrics = {};

        const cards = document.querySelectorAll('.metric-card');
        cards.forEach(card => {
            const metric = card.getAttribute('data-metric');
            const valueElement = card.querySelector('.metric-value');

            if (valueElement) {
                const target = parseFloat(valueElement.getAttribute('data-target'));
                metrics[metric] = target;
            }
        });

        return metrics;
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MetricsCards;
}
