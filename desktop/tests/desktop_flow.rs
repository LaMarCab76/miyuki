// Opt-in native WebView regression test. Uses its own temporary database and a live Haskell runner.
use std::{
    sync::mpsc,
    thread,
    time::{Duration, Instant},
};
use tauri::Manager;

fn main() {
    let mut context = tauri::generate_context!();
    let root = std::env::temp_dir().join(format!("miyuki-ui-{}", std::process::id()));
    std::fs::create_dir_all(&root).unwrap();
    context.config_mut().identifier = format!("org.mumuki.miyuki.test{}", std::process::id());
    context.config_mut().app.windows[0].data_directory = Some(root.join("webview"));
    let app = miyuki_desktop::builder().build(context).unwrap();
    let pdep = std::env::var_os("MIYUKI_TEST_CATALOG").map(std::path::PathBuf::from);
    let data = app.path().app_data_dir().unwrap();
    let status=app.run_return(move|app,event|{
        if let tauri::RunEvent::Ready=event{
            if let Some(path)=&pdep{miyuki_desktop::open_test_catalog(app,path.clone()).unwrap();}
            let pdep=pdep.is_some();
            // MIYUKI_UI_FLOW=objetos walks the built-in Objects book without any runner.
            let objetos=std::env::var("MIYUKI_UI_FLOW").as_deref()==Ok("objetos");
            let handle=app.clone();
            thread::spawn(move||{
                let w=handle.get_webview_window("main").unwrap();
                let deadline=Instant::now()+Duration::from_secs(65);
                let mut started=false;
                let mut previous_screen=String::new();
                while Instant::now()<deadline{
                    let (send,receive)=mpsc::channel();
                    if w.eval_with_callback("JSON.stringify({ready:!!document.getElementById('accept'), result:window.testResult, screen:document.querySelector('#main h1, #main h2')?.textContent || document.querySelector('dialog[open] h2')?.textContent, step:window.testStep, alert:document.getElementById('notice')?.textContent})",move|v|{let _=send.send(v);}).is_err(){break;}
                    if let Ok(raw)=receive.recv_timeout(Duration::from_secs(2)){
                        let value=serde_json::from_str::<String>(&raw).unwrap_or(raw);
                        if let Ok(state)=serde_json::from_str::<serde_json::Value>(&value){
                            let screen=format!("{} {}",state["screen"],state["step"]);
                            if screen!=previous_screen { eprintln!("Pantalla de prueba: {screen}");previous_screen=screen; }
                            if state["ready"]==true && !started{w.eval(if pdep {include_str!("catalog_flow.js")} else if objetos {include_str!("objetos_flow.js")} else {include_str!("desktop_flow.js")}).unwrap();started=true;}
                            if let Some(result)=state["result"].as_str(){eprintln!("Native UI: {result}");
                                if result=="ok" && std::env::var_os("MIYUKI_UI_INSPECT").is_some(){
                                    eprintln!("Window ready, pid={}",std::process::id());
                                    thread::sleep(Duration::from_secs(12));
                                }
                                handle.exit(if result=="ok"{0}else{1});return;}
                            if let Some(e)=state["alert"].as_str().filter(|s|!s.is_empty()){eprintln!("{e}");handle.exit(1);return;}
                        }
                    }
                    thread::sleep(Duration::from_millis(150));
                }
                eprintln!("Native UI timed out (started={started})");handle.exit(1);
            });
        }
    });
    let _ = std::fs::remove_dir_all(root);
    let _ = std::fs::remove_dir_all(data);
    std::process::exit(status);
}
