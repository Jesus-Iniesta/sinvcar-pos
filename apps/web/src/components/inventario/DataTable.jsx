import { useState } from "react";
import "../../styles/inventarios/DataTable.css";

export default function DataTable({
    columns,
    data,
    editable = false,
    onChange
}) {
    const [selectedRow, setSelectedRow] = useState(null);

    const handleCellChange = (rowIndex, key, value) => {
        const updated = [...data];
        updated[rowIndex] = {
            ...updated[rowIndex],
            [key]: value
        };
        onChange?.({
            rowIndex,
            row: updated[rowIndex],
            key,
            value,
            previousValue: data[rowIndex][key],
            data: updated
        });
    };

    const renderCell = (row, col, rowIndex) => {
        const value = row[col.key];

        if (!editable || col.readOnly) {
            if (col.type === "boolean") {
                return value ? "Activo" : "Inactivo";
            }
            if (col.type === "select") {
                return String(value ?? "--");
            }
            return String(value ?? "-");
        }

        switch (col.type) {
        case "number":
            return (
            <input
                type="number"
                value={value}
                onChange={e =>
                handleCellChange(rowIndex, col.key, Number(e.target.value))
                }
            />
            );

        case "boolean":
            return (
            <input
                type="checkbox"
                checked={!!value}
                onChange={e =>
                handleCellChange(rowIndex, col.key, e.target.checked)
                }
            />
            );

        case "date":
            return (
            <input
                type="date"
                value={value ? value.slice(0, 10) : ""}
                onChange={e =>
                handleCellChange(rowIndex, col.key, e.target.value)
                }
            />
            );

        case "select":
            return (
            <select
                value={value ?? ""}
                onChange={e =>
                handleCellChange(rowIndex, col.key, e.target.value)
                }
            >
                <option value="">--</option>
                {(col.options || []).map(opt => (
                <option key={opt} value={opt}>{opt}</option>
                ))}
            </select>
            );

        default:
            return (
            <input
                type="text"
                value={value}
                onChange={e =>
                handleCellChange(rowIndex, col.key, e.target.value)
                }
            />
            );
        }
    };

    return (
        <div className="table-container">
        <table className="data-table">
            <thead>
            <tr>
                {columns.map((col, i) => (
                <th
                    key={col.key}
                    className={i === 0 ? "sticky-col" : ""}
                >
                    {
                        col.label
                    }
                </th>
                ))}
            </tr>
            </thead>

            <tbody>
            {data.map((row, rowIndex) => (
                <tr
                key={rowIndex}
                className={selectedRow === rowIndex ? "selected" : ""}
                onClick={() => setSelectedRow(rowIndex)}
                >
                {columns.map((col, colIndex) => (
                    <td
                    key={col.key}
                    className={colIndex === 0 ? "sticky-col" : ""}
                    >
                    {renderCell(row, col, rowIndex)}
                    </td>
                ))}
                </tr>
            ))}
            </tbody>
        </table>
        </div>
    );
}
