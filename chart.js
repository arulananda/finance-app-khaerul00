// ===== CHART FUNCTIONS =====

const Charts = {
    financialChart: null,
    profitabilityChart: null,
    marginDistributionChart: null,

    // Create financial analysis chart
    createFinancialChart: function(data) {
        const ctx = document.getElementById('financialChart');
        if (!ctx) return;

        // Destroy existing chart if any
        if (this.financialChart) {
            this.financialChart.destroy();
        }

        this.financialChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Pendapatan', 'HPP', 'Biaya Operasional', 'Laba Kotor', 'Laba Bersih'],
                datasets: [{
                    label: 'Nilai (Rupiah)',
                    data: [data.revenue, data.cogs, data.expenses, data.grossProfit, data.netProfit],
                    backgroundColor: [
                        '#27ae60', // Pendapatan - hijau
                        '#e74c3c', // HPP - merah
                        '#f39c12', // Biaya - orange
                        '#3498db', // Laba Kotor - biru
                        '#9b59b6'  // Laba Bersih - ungu
                    ],
                    borderColor: [
                        '#219a52',
                        '#c0392b', 
                        '#d35400',
                        '#2980b9',
                        '#8e44ad'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: 'Grafik Analisis Keuangan'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                if (value >= 1000000000) {
                                    return 'Rp' + (value / 1000000000).toFixed(1) + 'M';
                                } else if (value >= 1000000) {
                                    return 'Rp' + (value / 1000000).toFixed(1) + 'Jt';
                                } else if (value >= 1000) {
                                    return 'Rp' + (value / 1000).toFixed(0) + 'Rb';
                                }
                                return 'Rp' + value;
                            }
                        }
                    }
                }
            }
        });
    },

    // Create profitability trend chart
    createProfitabilityChart: function() {
        const ctx = document.getElementById('profitabilityChart');
        if (!ctx) return;

        const userAnalysis = Database.getUserAnalysis();
        
        if (userAnalysis.length === 0) {
            ctx.innerHTML = '<p style="text-align: center; color: var(--gray); padding: 40px;">Tidak ada data untuk ditampilkan</p>';
            return;
        }

        // Destroy existing chart if any
        if (this.profitabilityChart) {
            this.profitabilityChart.destroy();
        }

        // Get last 6 records
        const recentData = userAnalysis.slice(0, 6).reverse();
        
        const labels = recentData.map(a => 
            `${a.companyName.substring(0, 15)}... (${Utils.formatPeriod(a.period)})`
        );
        const revenueData = recentData.map(a => a.revenue);
        const netProfitData = recentData.map(a => a.netProfit);
        const marginData = recentData.map(a => parseFloat(a.netMargin));

        this.profitabilityChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Pendapatan',
                        data: revenueData,
                        borderColor: '#27ae60',
                        backgroundColor: 'rgba(39, 174, 96, 0.1)',
                        yAxisID: 'y',
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'Laba Bersih',
                        data: netProfitData,
                        borderColor: '#3498db',
                        backgroundColor: 'rgba(52, 152, 219, 0.1)',
                        yAxisID: 'y',
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'Margin (%)',
                        data: marginData,
                        borderColor: '#e74c3c',
                        backgroundColor: 'rgba(231, 76, 60, 0.1)',
                        yAxisID: 'y1',
                        fill: true,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Nilai (Rupiah)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Margin (%)'
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });
    },

    // Create margin distribution chart
    createMarginDistributionChart: function() {
        const ctx = document.getElementById('marginDistributionChart');
        if (!ctx) return;

        const userAnalysis = Database.getUserAnalysis();
        
        if (userAnalysis.length === 0) {
            ctx.innerHTML = '<p style="text-align: center; color: var(--gray); padding: 40px;">Tidak ada data untuk ditampilkan</p>';
            return;
        }

        // Destroy existing chart if any
        if (this.marginDistributionChart) {
            this.marginDistributionChart.destroy();
        }

        const margins = userAnalysis.map(a => parseFloat(a.netMargin)).filter(m => !isNaN(m));
        
        const ranges = [
            { label: 'Excellent (>20%)', min: 20, max: 100, color: '#27ae60' },
            { label: 'Good (15-20%)', min: 15, max: 20, color: '#3498db' },
            { label: 'Fair (10-15%)', min: 10, max: 15, color: '#f39c12' },
            { label: 'Poor (5-10%)', min: 5, max: 10, color: '#e67e22' },
            { label: 'Critical (0-5%)', min: 0, max: 5, color: '#e74c3c' }
        ];

        const distribution = ranges.map(range => {
            return margins.filter(margin => margin > range.min && margin <= range.max).length;
        });

        this.marginDistributionChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ranges.map(range => range.label),
                datasets: [{
                    data: distribution,
                    backgroundColor: ranges.map(range => range.color),
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                    }
                }
            }
        });
    }
};
