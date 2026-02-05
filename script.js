document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const form = document.getElementById('calc-form');
    const unitRadios = document.querySelectorAll('input[name="units"]');
    const weightInput = document.getElementById('weight');
    const weightUnitLabel = document.getElementById('weight-unit');
    const heightInput = document.getElementById('height');
    const heightUnitLabel = document.getElementById('height-unit');
    const feetInput = document.getElementById('feet');
    const inchesInput = document.getElementById('inches');
    const errorMsg = document.getElementById('error-message');
    const resultsSection = document.getElementById('results-section');

    // State
    let currentUnit = 'metric';

    // Toggle Units
    unitRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentUnit = e.target.value;
            updateUnitUI();
        });
    });

    function updateUnitUI() {
        if (currentUnit === 'metric') {
            weightUnitLabel.textContent = '(kg)';
            weightInput.placeholder = '70';

            heightUnitLabel.textContent = '(cm)';
            heightInput.classList.remove('hidden');
            heightInput.required = true;
            feetInput.classList.add('hidden');
            inchesInput.classList.add('hidden');
            feetInput.required = false;
            inchesInput.required = false;
        } else {
            weightUnitLabel.textContent = '(lbs)';
            weightInput.placeholder = '150';

            heightUnitLabel.textContent = '(ft / in)';
            heightInput.classList.add('hidden');
            heightInput.required = false;
            feetInput.classList.remove('hidden');
            inchesInput.classList.remove('hidden');
            feetInput.required = true;
            inchesInput.required = true;
        }
    }

    // Form Submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateResults();
    });

    function calculateResults() {
        // Clear errors
        errorMsg.textContent = '';

        // Get Values
        const gender = document.querySelector('input[name="gender"]:checked').value;
        const age = parseInt(document.getElementById('age').value);
        let weight = parseFloat(weightInput.value);
        const activity = parseFloat(document.getElementById('activity').value);
        const goal = document.querySelector('input[name="goal"]:checked').value;

        // Height handling
        let height = 0;
        let weightInKg = weight; // Store for water calculation

        if (currentUnit === 'metric') {
            height = parseFloat(heightInput.value);
            weightInKg = weight;
        } else {
            const ft = parseFloat(feetInput.value);
            const inc = parseFloat(inchesInput.value);
            // Convert to cm: (ft * 12 + in) * 2.54
            height = ((ft * 12) + inc) * 2.54;
            // Convert weight lbs to kg: lbs / 2.20462
            weightInKg = weight / 2.20462;
        }

        // Validation
        if (!age || !weightInKg || !height) {
            errorMsg.textContent = 'Please fill in all valid numbers.';
            return;
        }

        // 1. Calculate BMR (Mifflin-St Jeor)
        // Men: (10 × weight) + (6.25 × height) - (5 × age) + 5
        // Women: (10 × weight) + (6.25 × height) - (5 × age) - 161
        let bmr = (10 * weightInKg) + (6.25 * height) - (5 * age);
        bmr += (gender === 'male') ? 5 : -161;

        // 2. Calculate TDEE
        let tdee = bmr * activity;

        // 3. Goal Adjustment
        if (goal === 'lose') {
            tdee -= 500;
        } else if (goal === 'gain') {
            tdee += 500;
        }

        // Prevent dangerous results
        if (tdee < 1200) tdee = 1200;

        // 4. BMI
        // Weight (kg) / Height (m)^2
        const heightM = height / 100;
        const bmi = weightInKg / (heightM * heightM);

        // Display Core Results
        displayResults(Math.round(tdee), Math.round(bmr), bmi, goal);

        // Display New Features
        calculateWater(weightInKg, activity);
        suggestFoods(goal);
    }

    function displayResults(tdee, bmr, bmi, goal) {
        // Show Card
        resultsSection.classList.remove('hidden');

        // Update Text
        document.getElementById('tdee-result').textContent = tdee.toLocaleString();
        document.getElementById('bmr-result').textContent = bmr.toLocaleString();

        // BMI Logic
        const bmiEl = document.getElementById('bmi-result');
        const bmiTag = document.getElementById('bmi-tag');
        bmiEl.textContent = bmi.toFixed(1);

        let bmiText = 'Normal';
        let bmiColor = '#10B981'; // Green

        if (bmi < 18.5) {
            bmiText = 'Underweight';
            bmiColor = '#38BDF8';
        } else if (bmi >= 25 && bmi < 30) {
            bmiText = 'Overweight';
            bmiColor = '#FACC15';
        } else if (bmi >= 30) {
            bmiText = 'Obese';
            bmiColor = '#FB7185';
        }
        bmiTag.textContent = bmiText;
        bmiTag.style.color = bmiColor;
        bmiTag.style.background = `${bmiColor}20`; // 20% opacity hex

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Macros
        calculateMacros(tdee, goal);
    }

    function calculateMacros(calories, goal) {
        // Macro Ratios per Goal
        let ratios = { p: 0.3, f: 0.35, c: 0.35 };

        if (goal === 'lose') {
            ratios = { p: 0.4, f: 0.3, c: 0.3 };
        } else if (goal === 'gain') {
            ratios = { p: 0.3, f: 0.25, c: 0.45 };
        }

        // Calories per macro
        // Protein: 4 cal/g, Fat: 9 cal/g, Carbs: 4 cal/g
        const pCals = calories * ratios.p;
        const fCals = calories * ratios.f;
        const cCals = calories * ratios.c;

        const pGrams = Math.round(pCals / 4);
        const fGrams = Math.round(fCals / 9);
        const cGrams = Math.round(cCals / 4);

        // Update DOM
        document.getElementById('protein-val').textContent = `${pGrams}g`;
        document.getElementById('fats-val').textContent = `${fGrams}g`;
        document.getElementById('carbs-val').textContent = `${cGrams}g`;

        // Animate Bars
        // Use timeout to allow transition to work if display:none was just removed
        setTimeout(() => {
            document.querySelector('.progress-fill.protein').style.width = `${ratios.p * 100}%`;
            document.querySelector('.progress-fill.fats').style.width = `${ratios.f * 100}%`;
            document.querySelector('.progress-fill.carbs').style.width = `${ratios.c * 100}%`;
        }, 100);
    }

    function calculateWater(weightKg, activity) {
        // Basic: 35ml per kg of bodyweight
        let waterLiters = (weightKg * 35) / 1000;

        // Activity adder
        // 1.2 -> 0, 1.375 -> 0.3, 1.55 -> 0.5, 1.725 -> 0.8, 1.9 -> 1.0
        if (activity > 1.2) waterLiters += 0.3;
        if (activity > 1.5) waterLiters += 0.2; // cumulative
        if (activity > 1.7) waterLiters += 0.3;

        document.getElementById('water-val').textContent = waterLiters.toFixed(1);
    }

    function suggestFoods(goal) {
        const foodList = document.getElementById('food-list');
        foodList.innerHTML = ''; // Clear prev

        let foods = [];

        if (goal === 'lose') {
            foods = [
                { name: 'Lean Chicken', icon: 'fa-drumstick-bite' },
                { name: 'Leafy Greens', icon: 'fa-leaf' },
                { name: 'White Fish', icon: 'fa-fish' },
                { name: 'Berries', icon: 'fa-apple-whole' }, // Generic fruit icon
                { name: 'Greek Yogurt', icon: 'fa-jar' }
            ];
        } else if (goal === 'gain') {
            foods = [
                { name: 'Steak / Red Meat', icon: 'fa-bacon' },
                { name: 'Sweet Potato', icon: 'fa-carrot' },
                { name: 'Whole Eggs', icon: 'fa-egg' },
                { name: 'Oats & Rice', icon: 'fa-bowl-rice' },
                { name: 'Avocado / Nuts', icon: 'fa-seedling' }
            ];
        } else {
            // Maintain
            foods = [
                { name: 'Balanced Meals', icon: 'fa-utensils' },
                { name: 'Whole Grains', icon: 'fa-bread-slice' },
                { name: 'Lean Protein', icon: 'fa-drumstick-bite' },
                { name: 'Fruits', icon: 'fa-apple-whole' },
                { name: 'Healthy Fats', icon: 'fa-oil-can' }
            ];
        }

        foods.forEach(food => {
            const div = document.createElement('div');
            div.className = 'food-item';
            div.innerHTML = `
                <div class="food-icon"><i class="fa-solid ${food.icon}"></i></div>
                <span>${food.name}</span>
            `;
            foodList.appendChild(div);
        });
    }

    // PDF Download - Native Print (Reliable)
    const downloadBtn = document.getElementById('download-btn');
    downloadBtn.addEventListener('click', () => {
        window.print();
    });
});
