import { useState, useMemo, useCallback } from 'react';
import { UploadCloud, TrendingUp, DollarSign, Package, Filter } from 'lucide-react';
import Plotly from 'plotly.js-dist-min';
import PlotlyFactory from 'react-plotly.js/factory';

const Plot = typeof PlotlyFactory === 'function' 
  ? PlotlyFactory(Plotly) 
  : PlotlyFactory.default(Plotly);

// Helper to parse currency strings to numbers
const parseNumber = (val) => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  return Number(val.toString().replace(/[^0-9.-]+/g, "")) || 0;
};

// Helper for formatting large numbers
const compactNumber = (num) => {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(num);
};

export default function App() {
  const [data, setData] = useState(null);
  
  // Slicers State
  const [selectedYears, setSelectedYears] = useState(['All']);
  const [selectedSegments, setSelectedSegments] = useState(['All']);
  const [selectedCountries, setSelectedCountries] = useState(['All']);
  const [error, setError] = useState('');

  // Slicer options derived from data
  const { years, segments, countries } = useMemo(() => {
    if (!data) return { years: [], segments: [], countries: [] };
    return {
      years: ['All', ...new Set(data.map(d => d.Year))].sort(),
      segments: ['All', ...new Set(data.map(d => d.Segment))].sort(),
      countries: ['All', ...new Set(data.map(d => d.Country))].sort(),
    };
  }, [data]);

  // Filtered dataset based on slicers
  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(row => {
      const matchYear = selectedYears.includes('All') || selectedYears.includes(row.Year.toString());
      const matchSegment = selectedSegments.includes('All') || selectedSegments.includes(row.Segment);
      const matchCountry = selectedCountries.includes('All') || selectedCountries.includes(row.Country);
      return matchYear && matchSegment && matchCountry;
    });
  }, [data, selectedYears, selectedSegments, selectedCountries]);

  // KPIs calculation
  const kpis = useMemo(() => {
    let totalSales = 0;
    let totalProfit = 0;
    let totalUnits = 0;
    
    filteredData.forEach(row => {
      totalSales += parseNumber(row.Sales);
      totalProfit += parseNumber(row.Profit);
      totalUnits += parseNumber(row['Units Sold']);
    });
    
    return {
      totalSales,
      totalProfit,
      totalUnits,
      profitMargin: totalSales > 0 ? (totalProfit / totalSales) * 100 : 0
    };
  }, [filteredData]);

  // Chart data extraction
  const chartData = useMemo(() => {
    if (!filteredData.length) return {};

    // 1. Time Series (Sales & Profit by Month/Year)
    // Create a composite key for sorting (Year-MonthNumber)
    const timeMap = {};
    filteredData.forEach(row => {
      const key = `${row.Year}-${String(row['Month Number']).padStart(2, '0')}`;
      const label = `${row['Month Name'].substring(0,3)} ${row.Year}`;
      if (!timeMap[key]) {
        timeMap[key] = { label, sales: 0, profit: 0, key };
      }
      timeMap[key].sales += parseNumber(row.Sales);
      timeMap[key].profit += parseNumber(row.Profit);
    });
    
    const timeSeries = Object.values(timeMap).sort((a, b) => a.key.localeCompare(b.key));
    const months = timeSeries.map(d => d.label);
    const monthlySales = timeSeries.map(d => d.sales);
    const monthlyProfit = timeSeries.map(d => d.profit);

    // 2. Bar Chart (Sales by Product)
    const productMap = {};
    filteredData.forEach(row => {
      const p = row.Product;
      productMap[p] = (productMap[p] || 0) + parseNumber(row.Sales);
    });
    const products = Object.keys(productMap).sort((a, b) => productMap[b] - productMap[a]);
    const productSales = products.map(p => productMap[p]);

    // 3. Pie Chart (Profit by Segment)
    const segmentMap = {};
    filteredData.forEach(row => {
      const s = row.Segment;
      // Use absolute profit for pie sizes to strictly represent magnitude if negatives exist,
      // but assuming positives here for simplicity. (Or use Max(0, profit))
      segmentMap[s] = (segmentMap[s] || 0) + Math.max(0, parseNumber(row.Profit));
    });
    const segNames = Object.keys(segmentMap);
    const segProfits = segNames.map(s => segmentMap[s]);

    return {
      months, monthlySales, monthlyProfit,
      products, productSales,
      segNames, segProfits
    };
  }, [filteredData]);

  // File Upload Handlers
  const handleFileUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      setError('Please upload a valid JSON file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        if (!Array.isArray(json)) throw new Error("JSON should be an array of objects");
        setData(json);
        setError('');
        // Reset filters when new data loaded
        setSelectedYears(['All']);
        setSelectedSegments(['All']);
        setSelectedCountries(['All']);
      } catch (err) {
        setError('Failed to parse JSON. Please ensure it matches the required array format.');
        console.error(err);
      }
    };
    reader.readAsText(file);
  }, []);

  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const mockEvent = { target: { files: e.dataTransfer.files } };
      handleFileUpload(mockEvent);
    }
  };

  // Shared Plotly layout styles
  const plotLayoutConfig = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: 'Inter, sans-serif', color: '#64748b' },
    margin: { t: 20, r: 20, l: 40, b: 40 },
    autosize: true
  };

  // Render Upload Screen if no data
  if (!data) {
    return (
      <div className="app-container">
        <header className="header">
          <h1>Sales Performance Dashboard</h1>
        </header>

        <div className="upload-container" onDragOver={handleDragOver} onDrop={handleDrop}>
          <UploadCloud size={64} className="upload-icon" />
          <p className="upload-text">Drag & Drop your JSON array here</p>
          <p className="upload-subtext">or click below to browse files</p>
          {error && <p style={{ color: 'var(--danger-color)', marginTop: '1rem' }}>{error}</p>}
          <label htmlFor="file-upload" style={{
            marginTop: '2rem',
            padding: '12px 24px',
            backgroundColor: 'var(--primary-color)',
            color: 'white',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600'
          }}>
            Browse Files
          </label>
          <input 
            id="file-upload" 
            type="file" 
            accept=".json,application/json" 
            onChange={handleFileUpload} 
            style={{ display: 'none' }} 
          />
        </div>
      </div>
    );
  }

  // Active Dashboard
  return (
    <div className="app-container">
      <header className="header">
        <h1>Sales Performance Dashboard</h1>
        <button 
          onClick={() => setData(null)}
          style={{
            padding: '8px 16px', border: '1px solid var(--border-color)', 
            background: 'var(--surface-color)', borderRadius: '8px', 
            cursor: 'pointer', fontWeight: 500
          }}>
          Upload New File
        </button>
      </header>

      {/* Slicer Panel */}
      <section className="filters-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', marginBottom: '8px' }}>
          <Filter size={18} color="var(--text-secondary)" />
          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Global Filters</span>
        </div>
        
        <div className="filter-group">
          <label>Year</label>
          <div className="checkbox-list">
            {years.map(y => (
              <label key={y} className="checkbox-label">
                <input 
                  type="checkbox" 
                  checked={selectedYears.includes(y.toString())} 
                  onChange={() => {
                    const val = y.toString();
                    if (val === 'All') { setSelectedYears(['All']); return; }
                    let next = selectedYears.includes(val) ? selectedYears.filter(v => v !== val) : [...selectedYears.filter(v => v !== 'All'), val];
                    if (next.length === 0) next = ['All'];
                    setSelectedYears(next);
                  }} 
                />
                {y}
              </label>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label>Segment</label>
          <div className="checkbox-list">
            {segments.map(s => (
              <label key={s} className="checkbox-label">
                <input 
                  type="checkbox" 
                  checked={selectedSegments.includes(s)} 
                  onChange={() => {
                    if (s === 'All') { setSelectedSegments(['All']); return; }
                    let next = selectedSegments.includes(s) ? selectedSegments.filter(v => v !== s) : [...selectedSegments.filter(v => v !== 'All'), s];
                    if (next.length === 0) next = ['All'];
                    setSelectedSegments(next);
                  }} 
                />
                {s}
              </label>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label>Country</label>
          <div className="checkbox-list">
            {countries.map(c => (
              <label key={c} className="checkbox-label">
                <input 
                  type="checkbox" 
                  checked={selectedCountries.includes(c)} 
                  onChange={() => {
                    if (c === 'All') { setSelectedCountries(['All']); return; }
                    let next = selectedCountries.includes(c) ? selectedCountries.filter(v => v !== c) : [...selectedCountries.filter(v => v !== 'All'), c];
                    if (next.length === 0) next = ['All'];
                    setSelectedCountries(next);
                  }} 
                />
                {c}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrapper" style={{background: '#eff6ff', color: '#3b82f6'}}>
            <DollarSign size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Total Sales</span>
            <span className="kpi-value">${compactNumber(kpis.totalSales)}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrapper" style={{background: '#ecfdf5', color: '#10b981'}}>
            <TrendingUp size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Total Profit</span>
            <span className="kpi-value">${compactNumber(kpis.totalProfit)}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrapper" style={{background: '#fef2f2', color: '#ef4444'}}>
            <Package size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Units Sold</span>
            <span className="kpi-value">{compactNumber(kpis.totalUnits)}</span>
          </div>
        </div>
      </section>

      {/* Charts Area */}
      <section className="charts-grid">
        
        {/* Time Series Chart */}
        <div className="chart-card full-width">
          <div className="chart-header">
            <h2 className="chart-title">Sales & Profit Over Time</h2>
          </div>
          <div className="chart-container">
            <Plot
              data={[
                {
                  x: chartData.months,
                  y: chartData.monthlySales,
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Sales',
                  line: { shape: 'spline', color: '#3b82f6', width: 3 },
                  fill: 'tozeroy',
                  fillcolor: 'rgba(59, 130, 246, 0.1)'
                },
                {
                  x: chartData.months,
                  y: chartData.monthlyProfit,
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Profit',
                  line: { shape: 'spline', color: '#10b981', width: 3 },
                }
              ]}
              layout={{
                ...plotLayoutConfig,
                hovermode: 'x unified',
                legend: { orientation: "h", y: -0.2 }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

        {/* Bar Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">Sales by Product</h2>
          </div>
          <div className="chart-container">
            <Plot
              data={[
                {
                  type: 'bar',
                  x: chartData.productSales,
                  y: chartData.products,
                  orientation: 'h',
                  marker: {
                    color: '#3b82f6',
                    opacity: 0.8,
                    line: { color: 'transparent', width: 0 }
                  }
                }
              ]}
              layout={{
                ...plotLayoutConfig,
                margin: { t: 10, r: 20, l: 80, b: 40 },
                xaxis: { showgrid: true, gridcolor: '#e2e8f0' },
                yaxis: { autorange: 'reversed' } // show top products at the top
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

        {/* Donut Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">Profit by Segment</h2>
          </div>
          <div className="chart-container">
            <Plot
              data={[
                {
                  type: 'pie',
                  labels: chartData.segNames,
                  values: chartData.segProfits,
                  hole: 0.6,
                  textinfo: 'percent',
                  hoverinfo: 'label+value+percent',
                  marker: {
                    colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
                  }
                }
              ]}
              layout={{
                ...plotLayoutConfig,
                margin: { t: 10, r: 10, l: 10, b: 10 },
                showlegend: true,
                legend: { orientation: "v", x: 1, y: 0.5 }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

      </section>
    </div>
  );
}
