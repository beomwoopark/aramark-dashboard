const branchData = [
    { name: "아라마크코리아본사", zeroWaste: 9395, ghg: 1095.3, cups: 24232.3, trees: 8.8, operatingDays: "246" },
    { name: "한국디지털미디어고등학교", zeroWaste: 31706, ghg: 3696.3, cups: 81776.5, trees: 29.6, operatingDays: "169" },
    { name: "롯데백화점 잠실", zeroWaste: 3922, ghg: 457.2, cups: 10115, trees: 3.7, operatingDays: "41" },
    { name: "롯데에비뉴엘 잠실", zeroWaste: 1488, ghg: 173.5, cups: 3838.5, trees: 1.4, operatingDays: "41" },
    { name: "삼진제약 향남공장", zeroWaste: 1952, ghg: 227.6, cups: 5035.4, trees: 1.8, operatingDays: "36" },
    { name: "이랜드R&D센터", zeroWaste: 1046, ghg: 122, cups: 2699.1, trees: 1, operatingDays: "34" }
];

function formatNumber(num) {
    if (num === undefined || num === null) return "0";
    return Math.round(num).toLocaleString();
}

// User provided monthly data: 82.3, 196.4, 250.9, 1,207.0, 901.7, 856.1, 503.9, 1,060.7, 712.2
const monthlyGHG = [82.3, 196.4, 250.9, 1207.0, 901.7, 856.1, 503.9, 1060.7, 712.2];
const monthLabels = ['25.04', '25.05', '25.06', '25.07', '25.08', '25.09', '25.10', '25.11', '25.12'];

function calculateCumulative(data) {
    let cumulative = [];
    let sum = 0;
    for (let val of data) {
        sum += val;
        cumulative.push(Math.round(sum));
    }
    return cumulative;
}

function renderDashboard() {
    // 1. Calculate Summary Totals
    const totalImpact = branchData.reduce((acc, curr) => {
        return {
            zeroWaste: acc.zeroWaste + curr.zeroWaste,
            ghg: acc.ghg + curr.ghg,
            cups: acc.cups + curr.cups,
            trees: acc.trees + curr.trees
        };
    }, { zeroWaste: 0, ghg: 0, cups: 0, trees: 0 });

    // 2. Render Top Summary with Custom Icons
    // Order: Zero Waste (Plate), GHG (Earth), Cups (Cup), Trees (Tree)
    const summaryContainer = document.getElementById('total-impact');
    const summaryItems = [
        { iconArg: "icon_plate.png", value: Math.round(totalImpact.zeroWaste), label: "누적 잔반제로", unit: "건" },
        { iconArg: "icon_earth.png", value: Math.round(totalImpact.ghg), label: "온실가스 저감량", unit: "kg CO₂-eq" },
        { iconArg: "icon_cup.png", value: Math.round(totalImpact.cups), label: "아낀 종이컵", unit: "개" },
        { iconArg: "icon_tree.png", value: Math.round(totalImpact.trees), label: "살린 나무", unit: "그루" }
    ];

    summaryContainer.innerHTML = summaryItems.map((item, index) => `
        <div class="summary-card">
            <img src="${item.iconArg}" alt="${item.label}" class="summary-icon-img" style="animation: pulse 2s ease-in-out infinite; animation-delay: ${index * 0.2}s;">
            <span class="summary-value">${formatNumber(item.value)}<span style="font-size:0.5em; margin-left:5px;">${item.unit}</span></span>
            <span class="summary-label">${item.label}</span>
        </div>
    `).join('');

    // 3. Render Branch List (Sidebar) - ONLY Zero Waste
    const branchList = document.getElementById('branch-list');
    branchList.innerHTML = branchData.map(branch => `
        <div class="branch-item">
            <div class="branch-info">
                <span class="branch-name">${branch.name}</span>
                <span class="branch-days">${branch.operatingDays}일 운영</span>
            </div>
            <div class="branch-stat">
                <div class="stat-val">${formatNumber(branch.zeroWaste)}</div>
                <div class="stat-lbl">잔반제로(건)</div>
            </div>
        </div>
    `).join('');

    // 4. Render Cumulative Trend Chart
    initTrendChart();
}

// Custom Chart.js plugin for pulse animation
const pulsePlugin = {
    id: 'pulseAnimation',
    afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        const meta = chart.getDatasetMeta(0);
        const lastPoint = meta.data[meta.data.length - 1];

        if (lastPoint && chart.animationComplete) {
            const x = lastPoint.x;
            const y = lastPoint.y;

            // Create pulsing circle
            const time = Date.now() / 1000;
            const scale = 1 + 0.2 * Math.abs(Math.sin(time * Math.PI));

            ctx.save();
            ctx.beginPath();
            ctx.arc(x, y, 10 * scale, 0, 2 * Math.PI);
            ctx.fillStyle = `rgba(0, 210, 255, ${0.3 / scale})`;
            ctx.fill();
            ctx.restore();
        }
    }
};

// Line drawing animation plugin
const lineDrawPlugin = {
    id: 'lineDrawing',
    beforeDatasetsDraw(chart) {
        if (!chart.animationComplete) {
            const ctx = chart.ctx;
            const chartArea = chart.chartArea;
            const elapsed = Date.now() - chart.animationStartTime;
            const duration = 2500;
            const progress = Math.min(elapsed / duration, 1);

            // Easing function (easeInOutQuart)
            const easeProgress = progress < 0.5
                ? 8 * progress * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 4) / 2;

            // Calculate clip width
            const clipWidth = chartArea.left + (chartArea.right - chartArea.left) * easeProgress;

            // Save context and apply clipping
            ctx.save();
            ctx.beginPath();
            ctx.rect(chartArea.left, chartArea.top, clipWidth - chartArea.left, chartArea.bottom - chartArea.top);
            ctx.clip();

            if (progress >= 1) {
                chart.animationComplete = true;
            }
        }
    },
    afterDatasetsDraw(chart) {
        if (!chart.animationComplete) {
            chart.ctx.restore();
        }
    }
};

function initTrendChart() {
    const ctx = document.getElementById('trendChart').getContext('2d');
    const cumulativeData = calculateCumulative(monthlyGHG);

    // Gradient Fill
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(0, 210, 255, 0.5)');
    gradient.addColorStop(1, 'rgba(0, 210, 255, 0.0)');

    Chart.defaults.color = '#a0a0b0';
    Chart.defaults.borderColor = 'rgba(255,255,255,0.1)';
    Chart.register(ChartDataLabels, pulsePlugin, lineDrawPlugin);

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: monthLabels,
            datasets: [{
                label: '누적 온실가스 저감량',
                data: cumulativeData,
                borderColor: '#00d2ff',
                backgroundColor: gradient,
                borderWidth: 3,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#00d2ff',
                pointRadius: function (context) {
                    return context.dataIndex === context.dataset.data.length - 1 ? 10 : 6;
                },
                pointHoverRadius: function (context) {
                    return context.dataIndex === context.dataset.data.length - 1 ? 12 : 8;
                },
                fill: true,
                tension: 0.4,
                datalabels: {
                    display: true,
                    align: 'top',
                    anchor: 'start',
                    color: '#fff',
                    font: {
                        weight: 'bold',
                        size: 16
                    },
                    formatter: function (value) {
                        return formatNumber(value);
                    },
                    offset: 8
                }
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 0
            },
            clip: false,
            // Disable clipping to show text outside chart area
            layout: {
                padding: {
                    top: 30,
                    right: 100,
                    // Generous padding for last data label
                    bottom: 20,
                    left: 50
                    // Generous padding for first data label
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    color: 'white',
                    clip: false
                    // Don't clip data labels
                },
                tooltip: { enabled: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    min: 0,
                    suggestedMax: 7000,
                    // 20% headroom above max data (~5771) for label space
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    ticks: { font: { size: 16 } }
                },
                x: {
                    offset: true,
                    // Move points away from edges
                    grid: { display: false },
                    ticks: { font: { size: 16 } }
                }
            }
        }
    });

    // Initialize animation state
    chart.animationComplete = false;
    chart.animationStartTime = Date.now();

    // Animation loop for smooth drawing and pulse effect
    function animate() {
        chart.update('none');
        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
}

// Sidebar Animation Loop
function startSidebarAnimation() {
    const items = document.querySelectorAll('.branch-item');
    if (!items.length) return;

    let currentIndex = 0;

    setInterval(() => {
        // Remove highlight from all
        items.forEach(item => item.classList.remove('branch-highlight'));

        // Add highlight to current
        if (items[currentIndex]) {
            items[currentIndex].classList.add('branch-highlight');
            items[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        // Move to next, loop back
        currentIndex++;
        if (currentIndex >= items.length) {
            currentIndex = 0;
        }
    }, 2000);
}

document.addEventListener('DOMContentLoaded', () => {
    renderDashboard();
    startSidebarAnimation();
});
