import { useState } from 'react';
import './App.css';

function App() {
  const defaultCols = 5;
  const defaultRows = 10;

  const generateHeaderName = (index: number) => {
    let name = '';
    let curr = index;
    while (curr >= 0) {
      name = String.fromCharCode(65 + (curr % 26)) + name;
      curr = Math.floor(curr / 26) - 1;
    }
    return name;
  };

  const [headers, setHeaders] = useState<string[]>(() =>
    Array.from({ length: defaultCols }, (_, i) => generateHeaderName(i))
  );

  const [data, setData] = useState<string[][]>(() => {
    return Array.from({ length: defaultRows }, () => Array(defaultCols).fill(''));
  });

  const [sortConfig, setSortConfig] = useState<{ key: number; direction: 'asc' | 'desc' } | null>(null);

  const handlePaste = (rowIndex: number, colIndex: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('Text');
    if (!text) return;

    const rows = text
      .replace(/\r\n/g, '\n')
      .split('\n')
      .filter((row, i, arr) => i < arr.length - 1 || row.length > 0)
      .map(row => row.split('\t'));

    if (rows.length === 0 || rows[0].length === 0) return;

    setHeaders(prev => {
      const requiredCols = colIndex + rows[0].length;
      if (requiredCols > prev.length) {
        const newHeaders = [...prev];
        for (let c = prev.length; c < requiredCols; c++) {
          newHeaders.push(generateHeaderName(c));
        }
        return newHeaders;
      }
      return prev;
    });

    setData(prevData => {
      const newData = prevData.map(r => [...r]);
      
      const maxColsNeeded = Math.max(newData[0]?.length || 0, colIndex + rows[0].length);
      const maxRowsNeeded = Math.max(newData.length, rowIndex + rows.length);

      // Expand columns if necessary
      for (let r = 0; r < newData.length; r++) {
        while (newData[r].length < maxColsNeeded) {
          newData[r].push('');
        }
      }

      // Expand rows if necessary
      while (newData.length < maxRowsNeeded) {
        newData.push(Array(maxColsNeeded).fill(''));
      }

      // Fill in pasted data
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (newData[rowIndex + r] !== undefined && newData[rowIndex + r][colIndex + c] !== undefined) {
            newData[rowIndex + r][colIndex + c] = rows[r][c] || '';
          }
        }
      }

      return newData;
    });
  };

  const handleChange = (rowIndex: number, colIndex: number, value: string) => {
    setData(prev => {
      const newData = [...prev];
      newData[rowIndex] = [...newData[rowIndex]];
      newData[rowIndex][colIndex] = value;
      return newData;
    });
  };

  const handleHeaderChange = (colIndex: number, value: string) => {
    setHeaders(prev => {
      const newHeaders = [...prev];
      newHeaders[colIndex] = value;
      return newHeaders;
    });
  };

  const handleSort = (columnIndex: number) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === columnIndex && sortConfig.direction === 'asc') {
      direction = 'desc';
    }

    setData(prevData => {
      const sortedData = [...prevData].sort((a, b) => {
        const valA = a[columnIndex] || '';
        const valB = b[columnIndex] || '';
        
        // Pushing empty spaces to the bottom of the column for readability always
        if (valA === '' && valB !== '') return 1;
        if (valA !== '' && valB === '') return -1;
        if (valA === '' && valB === '') return 0;
        
        const numA = Number(valA);
        const numB = Number(valB);
        
        // Sort numerically if both are valid numbers
        if (!isNaN(numA) && !isNaN(numB)) {
          return direction === 'asc' ? numA - numB : numB - numA;
        }
        
        // Otherwise sort completely lexically
        return direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      });
      return sortedData;
    });
    
    setSortConfig({ key: columnIndex, direction });
  };

  const addRow = () => {
    setData(prev => [...prev, Array(headers.length).fill('')]);
  };

  const addColumn = () => {
    setHeaders(prev => [...prev, generateHeaderName(prev.length)]);
    setData(prev => prev.map(row => [...row, '']));
  };

  const handleLogData = () => {
    const formattedData = data.map((row) => {
      const rowObject: Record<string, string> = {};
      headers.forEach((header, index) => {
        rowObject[header] = row[index] || '';
      });
      return rowObject;
    });

    console.log("=== EXCEL DATA ===");
    console.table(formattedData);
    console.log("Raw Headers:", headers);
    console.log("Raw Data:", data);
  };

  return (
    <div className="app-container">
      <div className="header">
        <h1>Excel Paster</h1>
        <p>Edit directly, paste data, edit column names, and sort table data actively.</p>
        
        <div className="controls">
          <button className="btn" onClick={addRow}>+ Add Row</button>
          <button className="btn" onClick={addColumn}>+ Add Column</button>
          <button className="btn log-btn" onClick={handleLogData}>🖨️ Log Data</button>
        </div>
      </div>

      <div className="content">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th className="corner-cell">#</th>
                {headers.map((header, colIndex) => (
                  <th key={`header-${colIndex}`}>
                    <div className="th-content">
                      <input
                        className="header-input"
                        value={header}
                        onChange={(e) => handleHeaderChange(colIndex, e.target.value)}
                        placeholder={`Column ${colIndex + 1}`}
                      />
                      <button 
                        className="sort-btn" 
                        onClick={() => handleSort(colIndex)} 
                        title={`Sort by column`}
                      >
                        {sortConfig?.key === colIndex ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, rowIndex) => (
                <tr key={`row-${rowIndex}`}>
                  <td className="row-number">{rowIndex + 1}</td>
                  {row.map((cell, colIndex) => (
                    <td key={`cell-${rowIndex}-${colIndex}`}>
                      <input
                        value={cell}
                        onChange={(e) => handleChange(rowIndex, colIndex, e.target.value)}
                        onPaste={(e) => handlePaste(rowIndex, colIndex, e)}
                        placeholder="..."
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default App;
