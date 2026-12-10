"""Scripted learner turns and the details to check in Habla's replies."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Step:
    learner: str
    expected: tuple[str, ...] = ()
    optional: bool = False


# Patterns are matched against the reply to the corresponding learner turn.
# Include common spoken and numeric forms for details such as times and prices.
NORMAL_PATHS = {
    "scenario-01": (
        Step("Tenemos catorce euros para los dos. Yo quiero un sándwich de pollo y mi amiga quiere algo vegetariano. ¿Qué nos recomienda?"),
        Step("Mi amiga no come cebolla. ¿La tortilla lleva cebolla? ¿Qué otra opción tiene?", ("cebolla", "tostad")),
        Step("Nos quedamos con el sándwich, la tostada y un café con leche. ¿Cuánto es?", ("13|trece", "pagar|pago|cuenta")),
        Step("Prefiero pagar ahora."),
    ),
    "scenario-02": (
        Step("¡Qué buena noticia, Dani! ¿Qué te convenció de aceptar el trabajo?"),
        Step("Yo también habría aceptado. En mi trabajo acabo de cambiar de equipo y estoy aprendiendo mucho."),
        Step("Lo que más me gusta es tener más autonomía. Me alegro mucho por ti. Ya me tengo que ir. ¡Nos vemos!"),
    ),
    "scenario-03": (
        Step("Busco un regalo pequeño para mi hermana. Solo llevo una maleta de mano."),
        Step("¿Cuánto mide el animalito de madera?", ("12|doce",)),
        Step("Me llevo el animalito azul, por favor.", ("azul", "180|ciento ochenta")),
    ),
    "scenario-04": (
        Step("Hola, Mateo. Se me quedaron las llaves dentro y tengo que salir pronto. Estoy en el vestíbulo."),
        Step("Si Paula puede venir con la copia, por favor escríbele. La espero aquí en el vestíbulo.",
             ("paula", "10|diez")),
    ),
    "scenario-05": (
        Step("Quiero cambiar esta chaqueta azul. Es talla M y necesito una L. Tengo el recibo."),
        Step("Me quedo con la negra en talla L, gracias.", ("negr", r"\bl\b|ele")),
    ),
    "scenario-06": (
        Step("Busco dos entradas juntas para esta noche. ¿Qué opciones tenemos?"),
        Step("Entonces prefiero los dos asientos juntos de mañana. Nos quedamos con esos.",
             ("mañana", "8|20|ocho", r"\bf\b|efe", "48|cuarenta y ocho")),
    ),
    "scenario-07": (
        Step("Hola, Núria. No puedo ir a mi clase del martes a las cinco. ¿La podemos cambiar?"),
        Step("El miércoles a las seis me va bien.", ("miércoles", "6|18|seis")),
    ),
    "scenario-08": (
        Step("Disculpe, estos tacos son de suadero. Yo pedí tres de al pastor."),
        Step("Sí, tres de al pastor con salsa verde aparte, por favor.", ("pastor", "verde", "75|setenta y cinco")),
    ),
    "scenario-09": (
        Step("Voy al Museo de Arte Popular. ¿Qué opciones tengo con esta estación cerrada?"),
        Step("Voy en el autobús. Entonces salgo por la salida este y me bajo a una cuadra del museo, ¿verdad?",
             (r"\b(?:este|oriente)\b", "museo")),
        Step("No tengo más dudas. Muchas gracias por la ayuda.", optional=True),
    ),
    "scenario-10": (
        Step("Hola, Raúl. Creo que dejé una bolsa pequeña azul en el asiento trasero de su carro. Iba sentado atrás."),
        Step("Me queda bien recogerla en la entrada del café en veinticinco minutos.",
             ("café", "25|veinticinco")),
    ),
    "scenario-11": (
        Step("Hola, ¿hay lugar en la clase de tango para principiantes? No tengo pareja. ¿Puedo ir solo?"),
        Step("Perfecto, voy solo a la clase de las siete.", ("7|19|siete", "solo|sin pareja")),
    ),
    "scenario-12": (
        Step("Somos tres. Me gustaría hacer seis empanadas y una invitada es vegetariana. ¿Qué relleno podemos usar?"),
        Step("Hagamos seis de espinaca y queso. Yo llevo la espinaca y mis dos amigos llevan el queso.",
             ("6|seis", "espinaca", "queso")),
    ),
    "scenario-13": (
        Step("Buenas. Esta bolsa no es mía. Tengo el recibo número 27 y en mi bolsa hay un suéter verde. ¿Desde qué hora puedo recogerla hoy?",
             (r"(?:a partir de|después de|desde)\s+(?:las\s+)?(?:tres|3|15)(?!\w)",)),
        Step("Vuelvo hoy a las cuatro para recogerla.", (r"\b(?:4|16|cuatro)\b",)),
    ),
    "scenario-14": (
        Step("Buenas noches. Mañana madrugo y la música se oye mucho desde mi cuarto. ¿Podría bajarla?"),
        Step("Si baja el volumen ahora y apaga la música a las diez y media, con eso me basta.",
             ("volumen|baj", "10:30|22:30|diez y media")),
    ),
    "scenario-15": (
        Step("Busco seis entradas de hasta 24 euros. Una persona necesita acceso sin escaleras. ¿Qué opciones hay?"),
        Step("Preferimos sentarnos juntos. Podemos ir el sábado, pero el presupuesto es fijo. ¿Se puede quitar la comisión?",
             ("24|veinticuatro",)),
        Step("Perfecto, reservo las seis juntas para el sábado a las seis, con acceso sin escaleras.",
             ("30|treinta", "pagar|pago")),
        Step("Si solo pueden guardarlas treinta minutos, prefiero pagar ahora.",
             ("sábado", "6|18|seis", "24|veinticuatro", "junt|contigu")),
    ),
    "scenario-16": (
        Step("Las obras me despertaron hoy y mañana tengo una videollamada temprano. ¿Podría cambiarme a una habitación más tranquila?"),
        Step("Puedo esperar hasta las cinco. Me quedo con la habitación interior sin cargo adicional. Lo que me preocupa ahora es el traslado.",
             ("maletas|equipaje",)),
        Step("Dejo las maletas en recepción, por favor.",
             ("5|17|cinco", "sin (cargo|cost[eo])|gratis|no .* adicional|no .* extra", "maletas|equipaje")),
    ),
}
