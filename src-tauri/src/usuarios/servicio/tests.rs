use super::*;
use crate::db::{conexion, migraciones};

fn base() -> Connection {
    let mut db = conexion::abrir_en_memoria().unwrap();
    migraciones::ejecutar(&mut db, crate::MIGRACIONES).unwrap();
    repo::restaurar(&db).unwrap();
    db
}

#[test]
fn solo_restaura_sesion_recordada() {
    let db = base();
    crear(&db, datos(1), "prueba", true).unwrap();
    for recordar in [false, true] {
        login(&db, "ana1", "prueba", recordar).unwrap();
        db.execute_batch("DROP TABLE temp.sesion_local").unwrap();
        repo::restaurar(&db).unwrap();
        assert_eq!(estado(&db).unwrap().cuenta.is_some(), recordar);
    }
}

fn datos(n: u8) -> Datos {
    Datos {
        nombre: "Ana".into(),
        primero: "Díaz".into(),
        segundo: "Pérez".into(),
        usuario: format!("ana{n}"),
        correo: format!("ANA{n}@example.com"),
        cedula: format!("12345678{n}"),
        telefono: format!("8888888{n}"),
        activo: true,
        rol: "Vendedor".into(),
    }
}

#[test]
fn acceso_y_permisos() {
    let db = base();
    assert!(estado(&db).unwrap().inicial);
    assert!(listar(&db).is_err());
    assert!(crear(&db, datos(2), "prueba", false).is_err());
    crear(&db, datos(1), "prueba", true).unwrap();
    assert!(crear(&db, datos(2), "prueba", true).is_err());
    assert!(login(&db, "ana1", "incorrecta", false).is_err());
    let admin = login(&db, "ana1", "prueba", true).unwrap().cuenta.unwrap();
    assert_eq!(admin.datos.rol, "Administrador");
    assert_eq!(admin.datos.correo, "ana1@example.com");
    assert!(
        editar(
            &db,
            1,
            Datos {
                activo: false,
                ..admin.datos
            }
        )
        .is_err()
    );
    assert!(permisos(&db, 1, vec![]).is_err());
    crear(&db, datos(2), "prueba", false).unwrap();
    assert!(
        editar(
            &db,
            2,
            Datos {
                correo: datos(1).correo,
                ..datos(2)
            }
        )
        .is_err()
    );
    editar(
        &db,
        2,
        Datos {
            activo: false,
            ..datos(2)
        },
    )
    .unwrap();
    assert!(login(&db, "ana2", "prueba", false).is_err());
    editar(&db, 2, datos(2)).unwrap();
    salir(&db).unwrap();
    assert!(estado(&db).unwrap().cuenta.is_none());
    login(&db, "ana2", "prueba", false).unwrap();
    assert!(listar(&db).is_err());
    assert!(permisos(&db, 2, vec!["Usuarios".into()]).is_err());
    login(&db, "ana1", "prueba", true).unwrap();
    permisos(&db, 2, vec!["Usuarios".into()]).unwrap();
    assert!(permisos(&db, 2, vec!["inválido".into()]).is_err());
    login(&db, "ana2", "prueba", false).unwrap();
    assert_eq!(listar(&db).unwrap().len(), 2);
    assert!(
        editar(
            &db,
            2,
            Datos {
                activo: false,
                ..datos(2)
            }
        )
        .is_err()
    );
}

#[test]
fn clave_y_vencimiento() {
    let db = base();
    assert!(crear(&db, datos(1), "corta", true).is_err());
    assert!(
        crear(
            &db,
            Datos {
                cedula: "1".into(),
                ..datos(1)
            },
            "prueba",
            true
        )
        .is_err()
    );
    crear(&db, datos(1), "prueba", true).unwrap();
    login(&db, "ana1", "prueba", false).unwrap();
    assert!(cambiar_clave(&db, "incorrecta", "distinta").is_err());
    cambiar_clave(&db, "prueba", "distinta").unwrap();
    salir(&db).unwrap();
    assert!(login(&db, "ana1", "prueba", false).is_err());
    login(&db, "ana1", "distinta", true).unwrap();
    db.execute("UPDATE sesion SET vence=0", []).unwrap();
    assert!(listar(&db).is_err());
}
