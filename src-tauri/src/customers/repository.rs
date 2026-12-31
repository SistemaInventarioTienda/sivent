use super::{Customer, CustomerData};
use crate::operation::{AppResult, Error};
use rusqlite::{Connection, params};

pub fn list(db: &Connection) -> AppResult<Vec<Customer>> {
    let mut query = db.prepare(
        "SELECT c.id, identification, name, first_surname, second_surname, address, active,
                group_concat(p.phone ORDER BY p.id)
         FROM customers c LEFT JOIN customer_phones p ON p.customer_id=c.id
         GROUP BY c.id ORDER BY c.id DESC",
    )?;
    let rows = query.query_map([], |row| {
        Ok(Customer {
            id: row.get(0)?,
            data: CustomerData {
                identification: row.get(1)?,
                name: row.get(2)?,
                first_surname: row.get(3)?,
                second_surname: row.get(4)?,
                address: row.get(5)?,
                phones: row
                    .get::<_, Option<String>>(7)?
                    .unwrap_or_default()
                    .split_terminator(',')
                    .map(String::from)
                    .collect(),
            },
            active: row.get(6)?,
        })
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

pub fn set_active(db: &Connection, id: i64, active: bool) -> AppResult<()> {
    if db.execute(
        "UPDATE customers SET active=? WHERE id=?",
        params![active, id],
    )? == 0
    {
        return Err("El cliente ya no existe.".into());
    }
    Ok(())
}

pub fn save(db: &Connection, id: Option<i64>, data: &CustomerData) -> AppResult<()> {
    let tx = db.unchecked_transaction()?;
    let customer_id = if let Some(id) = id {
        let count = tx.execute(
            "UPDATE customers SET name=?, first_surname=?, second_surname=?, address=?
            WHERE identification=? AND id=?",
            params![
                data.name,
                data.first_surname,
                data.second_surname,
                data.address,
                data.identification,
                id
            ],
        )?;
        if count == 0 {
            return Err("No se encontró el cliente con esa cédula.".into());
        }
        tx.execute("DELETE FROM customer_phones WHERE customer_id=?", [id])?;
        id
    } else {
        tx.execute(
            "INSERT INTO customers(name,first_surname,second_surname,address,identification)
            VALUES (?,?,?,?,?)",
            params![
                data.name,
                data.first_surname,
                data.second_surname,
                data.address,
                data.identification
            ],
        )?;
        tx.last_insert_rowid()
    };
    for phone in &data.phones {
        if tx.execute(
            "INSERT INTO customer_phones(customer_id,phone) VALUES (?,?)
            ON CONFLICT(phone) DO NOTHING",
            params![customer_id, phone],
        )? == 0
        {
            return Err(Error(format!(
                "El teléfono {phone} ya pertenece a otro cliente."
            )));
        }
    }
    tx.commit()?;
    Ok(())
}
