const fs = require('fs');

const segments = ['Government', 'Enterprise', 'Midmarket', 'Small Business', 'Channel Partners'];
const countries = ['Canada', 'France', 'Germany', 'Mexico', 'United States'];
const products = ['Carretera', 'Montana', 'Paseo', 'Velo', 'VTT', 'Amarilla'];
const discountBands = ['None', 'Low', 'Medium', 'High'];

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const years = [2013, 2014];

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateMockData(numRows = 500) {
  const data = [];
  for (let i = 0; i < numRows; i++) {
    const segment = randomChoice(segments);
    const country = randomChoice(countries);
    const product = randomChoice(products);
    const discountBand = randomChoice(discountBands);
    const year = randomChoice(years);
    const monthIndex = Math.floor(Math.random() * 12);
    const month = months[monthIndex];
    const dateStr = `${monthIndex + 1}/1/${year}`;

    const unitsSold = parseFloat((Math.random() * 3000 + 100).toFixed(1));
    const mfgPrice = parseFloat((Math.random() * 250 + 10).toFixed(2));
    const salePrice = mfgPrice * (1 + Math.random() * 1.5);
    const grossSales = unitsSold * salePrice;
    
    let discountPercent = 0;
    if (discountBand === 'Low') discountPercent = 0.05;
    if (discountBand === 'Medium') discountPercent = 0.10;
    if (discountBand === 'High') discountPercent = 0.15;
    
    const discounts = grossSales * discountPercent;
    const sales = grossSales - discounts;
    const cogs = unitsSold * mfgPrice;
    const profit = sales - cogs;

    data.push({
      "Segment": segment,
      "Country": country,
      "Product": product,
      "Discount Band": discountBand,
      "Units Sold": unitsSold,
      "Manufacturing Price": `$ ${mfgPrice.toFixed(2)}`,
      "Sale Price": `$ ${salePrice.toFixed(2)}`,
      "Gross Sales": `$ ${grossSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      "Discounts": discountPercent === 0 ? "$ -" : `$ ${discounts.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      "Sales": `$ ${sales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      "COGS": `$ ${cogs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      "Profit": `$ ${profit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      "Date": dateStr,
      "Month Number": monthIndex + 1,
      "Month Name": month,
      "Year": year
    });
  }
  return data;
}

const mockData = generateMockData(500);
fs.writeFileSync('mock_sales_data.json', JSON.stringify(mockData, null, 2));
console.log('Successfully generated mock_sales_data.json with 500 records.');
