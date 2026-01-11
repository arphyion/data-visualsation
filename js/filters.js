/**
 * Filter Controller
 * Manages dashboard filters and dispatches updates to charts
 */

class FilterController {
    constructor(data, onFilterChange) {
        this.originalData = data;
        this.onFilterChange = onFilterChange;

        this.state = {
            gender: ['male', 'female'],
            smoker: ['yes', 'no'],
            region: ['southwest', 'southeast', 'northwest', 'northeast'],
            ageRange: [18, 64],
            bmiRange: [15, 54]
        };

        // Debounce timer
        this.debounceTimer = null;

        this.init();
    }

    init() {
        this.renderFilterPanel();
        this.attachEventListeners();
    }

    renderFilterPanel() {
        const container = document.querySelector('.filter-panel-container');
        if (!container) return; // Should be created in index.html first

        container.innerHTML = `
      <div class="filter-header">
        <h3>Filter Data</h3>
        <button id="reset-filters" class="reset-btn" aria-label="Reset all filters">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
            <path d="M3 3v5h5"></path>
          </svg>
          Reset
        </button>
      </div>

      <div class="filter-group">
        <label>Gender</label>
        <div class="checkbox-group">
          <label class="checkbox-label">
            <input type="checkbox" name="gender" value="male" checked>
            <span>Male</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" name="gender" value="female" checked>
            <span>Female</span>
          </label>
        </div>
      </div>

      <div class="filter-group">
        <label>Smoker Status</label>
        <div class="toggle-group">
          <label class="toggle-switch">
             <input type="checkbox" name="smoker" value="yes" checked>
             <span class="toggle-slider"></span>
             <span class="toggle-label">Smoker</span>
          </label>
           <label class="toggle-switch">
             <input type="checkbox" name="smoker" value="no" checked>
             <span class="toggle-slider"></span>
             <span class="toggle-label">Non-Smoker</span>
          </label>
        </div>
      </div>

      <div class="filter-group">
        <label>Regions</label>
        <div class="pill-group">
          <button class="pill active" data-filter="region" data-value="northeast">Northeast</button>
          <button class="pill active" data-filter="region" data-value="northwest">Northwest</button>
          <button class="pill active" data-filter="region" data-value="southeast">Southeast</button>
          <button class="pill active" data-filter="region" data-value="southwest">Southwest</button>
        </div>
      </div>

      <div class="filter-group">
        <label>Age Range: <span id="age-label">18 - 64</span></label>
        <div class="range-slider-container">
           <input type="range" id="age-min" min="18" max="64" value="18" class="range-slider">
           <input type="range" id="age-max" min="18" max="64" value="64" class="range-slider">
           <div class="slider-track" id="age-track"></div>
        </div>
      </div>
    `;

        // Initial CSS required for double range slider logic is tricky without dedicated library
        // For MVP simplicity, I'm using two separate inputs but they need logic to not cross each other
        // Or I'll keep it simple with just min/max labels updating
    }

    attachEventListeners() {
        // Buttons
        document.getElementById('reset-filters').addEventListener('click', () => this.resetFilters());

        // Checkboxes (Gender)
        document.querySelectorAll('input[name="gender"]').forEach(input => {
            input.addEventListener('change', () => this.updateStateFromDOM());
        });

        // Toggles (Smoker)
        document.querySelectorAll('input[name="smoker"]').forEach(input => {
            input.addEventListener('change', () => this.updateStateFromDOM());
        });

        // Pills (Region)
        document.querySelectorAll('.pill[data-filter="region"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.classList.toggle('active');
                this.updateStateFromDOM();
            });
        });

        // Range Sliders (Age)
        const ageMin = document.getElementById('age-min');
        const ageMax = document.getElementById('age-max');

        const updateAgeDisplay = () => {
            if (parseInt(ageMin.value) > parseInt(ageMax.value)) {
                const temp = ageMin.value;
                ageMin.value = ageMax.value;
                ageMax.value = temp;
            }
            document.getElementById('age-label').textContent = `${ageMin.value} - ${ageMax.value}`;
            this.debouncedUpdate();
        };

        ageMin.addEventListener('input', updateAgeDisplay);
        ageMax.addEventListener('input', updateAgeDisplay);
    }

    updateStateFromDOM() {
        // Gender
        this.state.gender = Array.from(document.querySelectorAll('input[name="gender"]:checked')).map(el => el.value);

        // Smoker
        this.state.smoker = Array.from(document.querySelectorAll('input[name="smoker"]:checked')).map(el => el.value);

        // Regions
        this.state.region = Array.from(document.querySelectorAll('.pill[data-filter="region"].active')).map(el => el.dataset.value);

        // Age
        const minAge = parseInt(document.getElementById('age-min').value);
        const maxAge = parseInt(document.getElementById('age-max').value);
        this.state.ageRange = [minAge, maxAge];

        this.applyFilters();
    }

    debouncedUpdate() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.updateStateFromDOM();
        }, 300);
    }

    resetFilters() {
        // Reset DOM elements
        document.querySelectorAll('input[name="gender"]').forEach(el => el.checked = true);
        document.querySelectorAll('input[name="smoker"]').forEach(el => el.checked = true);
        document.querySelectorAll('.pill[data-filter="region"]').forEach(el => el.classList.add('active'));

        const ageMin = document.getElementById('age-min');
        const ageMax = document.getElementById('age-max');
        ageMin.value = 18;
        ageMax.value = 64;
        document.getElementById('age-label').textContent = "18 - 64";

        this.updateStateFromDOM();
    }

    applyFilters() {
        const filteredData = this.originalData.filter(d => {
            // Filter by Gender
            if (!this.state.gender.includes(d.sex)) return false;

            // Filter by Smoker
            if (!this.state.smoker.includes(d.smoker)) return false;

            // Filter by Region
            if (!this.state.region.includes(d.region)) return false;

            // Filter by Age
            if (d.age < this.state.ageRange[0] || d.age > this.state.ageRange[1]) return false;

            return true;
        });

        if (this.onFilterChange) {
            this.onFilterChange(filteredData);
        }
    }
}
